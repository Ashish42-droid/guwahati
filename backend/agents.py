"""
Multi-agent coordinator for Spend It Right backed by 1,607 real TikTok creators
and 199,000 real day-7 posts (lingbow/tiktok-video-engagement-200k).
Combines Trend Scout, Influencer Intel (trained CQR-Quantile ML), and Campaign Auditor
into one unified, explainable, fast (<100ms) spending plan.
"""
from __future__ import annotations

import re
import numpy as np
import pandas as pd

from backend.data_pipeline import CUTOFF_DATE, TOPICS, SUBTOPICS, load_dataset
from backend.models import (
    InfluencerIntelModel,
    TrendScoutModel,
    CampaignAuditorModel,
    build_causal_features,
)


class SpendItRightEngine:
    def __init__(self):
        self.creators_df, self.posts_df = load_dataset()
        self.feat_df = build_causal_features(self.posts_df, self.creators_df)
        self.train_df = self.feat_df[self.feat_df["post_date"] < CUTOFF_DATE].copy()

        self.intel = InfluencerIntelModel()
        self.intel.fit(self.train_df)

        self.trend = TrendScoutModel()
        self.trend.fit(self.train_df)

        self.auditor = CampaignAuditorModel()
        self.auditor.fit(self.train_df)

        # Latest pre-cutoff state per creator for vectorized batch inference
        self.latest_snapshot = (
            self.train_df.sort_values("post_date")
            .groupby("creator_id")
            .tail(1)
            .set_index("creator_id")
        )
        # Pre-cutoff average log-views over last 5 posts for smoother creator baseline
        recent5 = self.train_df.sort_values("post_date").groupby("creator_id").tail(5)
        self.recent5_stats = (
            recent5.groupby("creator_id")
            .agg(
                recent5_avg_log=("log_views", "mean"),
                recent5_avg_eng=("engagement_rate", "mean"),
            )
        )

    def parse_goal(self, goal_text: str, explicit_budget: int | None = None) -> dict:
        text = goal_text.lower()

        # Budget extraction
        budget = explicit_budget
        has_budget = explicit_budget is not None
        lakh_match = re.search(r"(\d+(?:\.\d+)?)\s*(?:lakh|lac|l\b)", text)
        num_match = re.search(r"₹\s*(\d[\d,]{3,})|\b(\d[\d,]{4,})\b", text)
        if budget is None:
            if lakh_match:
                budget = int(float(lakh_match.group(1)) * 100_000)
                has_budget = True
            elif num_match:
                raw = num_match.group(1) or num_match.group(2)
                budget = int(raw.replace(",", ""))
                has_budget = True
            else:
                budget = 1_000_000

        # Map plain-language goal to real dataset topics & niche subtopics
        inferred_topics = []
        inferred_subtopics = []

        if any(k in text for k in ["sunscreen", "spf", "sunblock", "uv"]):
            inferred_topics.extend(["Beauty_Fashion", "Shopping_Products", "Lifestyle"])
            inferred_subtopics.extend(["sunscreen", "skincare", "beauty", "review", "tutorial"])
        if any(k in text for k in ["skincare", "skin", "serum", "moisturizer", "cleanser", "acne", "glow"]):
            inferred_topics.extend(["Beauty_Fashion", "Lifestyle", "Shopping_Products"])
            inferred_subtopics.extend(["skincare", "beauty", "tutorial", "grwm"])
        if any(k in text for k in ["makeup", "lipstick", "beauty", "cosmetic", "hair"]):
            inferred_topics.extend(["Beauty_Fashion", "Shopping_Products"])
            inferred_subtopics.extend(["makeup", "beauty", "grwm", "tutorial"])
        if any(k in text for k in ["college", "student", "campus", "hostel", "dorm", "university", "youth", "gen z"]):
            inferred_topics.extend(["Lifestyle", "Life_hacks_Personal_growth"])
            inferred_subtopics.extend(["college", "budget", "grwm"])
        if any(k in text for k in ["fitness", "gym", "workout", "protein", "health", "sport", "running"]):
            inferred_topics.extend(["Sports_Fitness", "Lifestyle"])
            inferred_subtopics.extend(["fitness"])
        if any(k in text for k in ["food", "snack", "drink", "coffee", "cook", "recipe", "kitchen"]):
            inferred_topics.extend(["Cooking_Food", "Lifestyle"])
            inferred_subtopics.extend(["cooking"])
        if any(k in text for k in ["tech", "app", "laptop", "phone", "gadget", "desk"]):
            inferred_topics.extend(["Life_hacks_Personal_growth", "Shopping_Products"])
            inferred_subtopics.extend(["tech", "review"])
        if any(k in text for k in ["budget", "affordable", "cheap", "dupe"]):
            inferred_subtopics.append("budget")

        if not inferred_topics:
            inferred_topics = ["Beauty_Fashion", "Lifestyle", "Shopping_Products"]
        if not inferred_subtopics:
            inferred_subtopics = ["skincare", "review", "tutorial"]

        inferred_topics = list(dict.fromkeys(inferred_topics))
        inferred_subtopics = list(dict.fromkeys(inferred_subtopics))

        preferred_format = "general"
        if "tutorial" in text or "how to" in text:
            preferred_format = "tutorial"
        elif "review" in text or "unbox" in text:
            preferred_format = "review"
        elif "grwm" in text:
            preferred_format = "grwm"

        tier_pref = None
        if any(k in text for k in ["micro", "rising", "small", "emerging"]):
            tier_pref = "micro_nano"
        elif any(k in text for k in ["macro", "big", "celebrity", "large"]):
            tier_pref = "macro_mid"

        # Detect if goal is too vague and would benefit from a clarifying question
        clarifying_question = None
        if len(goal_text.strip().split()) <= 4 and not has_budget:
            clarifying_question = (
                "I inferred a starter beauty/lifestyle plan at ₹10,00,000. "
                "Two details would change the picks: (1) what is your target budget, and "
                "(2) is this for a niche audience like college students or broad awareness?"
            )

        return {
            "goal_text": goal_text,
            "budget_inr": budget,
            "inferred_topics": inferred_topics,
            "inferred_subtopics": inferred_subtopics,
            "preferred_format": preferred_format,
            "tier_preference": tier_pref,
            "clarifying_question": clarifying_question,
        }

    def generate_plan(
        self,
        goal_text: str,
        budget_inr: int | None = None,
        exclude_creators: list[str] | None = None,
        include_creators: list[str] | None = None,
    ) -> dict:
        parsed = self.parse_goal(goal_text, budget_inr)
        budget = parsed["budget_inr"]
        target_topics = set(parsed["inferred_topics"])
        target_subtopics = set(parsed["inferred_subtopics"])
        pref_format = parsed["preferred_format"]
        tier_pref = parsed["tier_preference"]
        exclude_set = set(exclude_creators or [])
        include_set = set(include_creators or [])

        # Build vectorized batch dataframe across all 1,607 creators
        c_df = self.creators_df[~self.creators_df["creator_id"].isin(exclude_set)].copy()
        snap_df = self.latest_snapshot.loc[c_df["creator_id"]].reset_index()

        # Override topic & format to evaluate how each creator would perform on THIS campaign's post
        eval_topics = []
        best_subtopics = []
        topic_fit_scores = []
        for _, row in c_df.iterrows():
            c_topic = row["primary_topic"]
            c_subs = set(row["top_subtopics"].split("|")) if row["top_subtopics"] != "general" else set()
            sub_overlap = c_subs.intersection(target_subtopics)

            if sub_overlap:
                best_sub = sorted(sub_overlap)[0]
                fit = 1.45 if len(sub_overlap) >= 2 else 1.30
            elif c_topic in target_topics:
                best_sub = None
                fit = 1.15
            else:
                best_sub = None
                fit = 0.60

            # Prefer creators whose recent posts are predominantly English when query is in English
            if row["english_ratio"] < 0.3:
                fit *= 0.65

            if tier_pref == "micro_nano" and row["tier"] in ("nano", "micro"):
                fit *= 1.25
            elif tier_pref == "macro_mid" and row["tier"] in ("mid", "macro"):
                fit *= 1.25

            eval_topics.append(c_topic if c_topic in target_topics else parsed["inferred_topics"][0])
            best_subtopics.append(best_sub)
            topic_fit_scores.append(fit)

        # Predict with Influencer Intel (batch call ~30ms)
        batch = snap_df.copy()
        # Use smoother 5-post recent average for inference stability
        r5 = self.recent5_stats.loc[c_df["creator_id"]].reset_index()
        batch["hist_recent3_log_views"] = r5["recent5_avg_log"].values
        batch["topic"] = pd.Categorical(eval_topics, categories=self.intel.topic_categories)
        if pref_format != "general":
            batch["format_tag"] = pd.Categorical([pref_format] * len(batch), categories=self.intel.format_categories)
        else:
            batch["format_tag"] = pd.Categorical(c_df["preferred_format"].values, categories=self.intel.format_categories)

        preds = self.intel.predict_interval(batch)

        candidates = []
        for idx, (_, c) in enumerate(c_df.iterrows()):
            cid = c["creator_id"]
            p_low = int(preds["pred_low"].iloc[idx])
            p_med = int(preds["pred_median"].iloc[idx])
            p_high = int(preds["pred_high"].iloc[idx])
            ev_topic = eval_topics[idx]
            best_sub = best_subtopics[idx]
            fit = topic_fit_scores[idx]

            trend_info = self.trend.get_topic_forecast(ev_topic, best_sub)
            audit_info = self.auditor.audit_creator(cid)

            trend_mult = 1.0 + max(-0.15, min(0.30, trend_info["weekly_growth_pct"] / 15.0))
            conflict_note = None
            if trend_info["status"] in ("fast_growing", "growing") and audit_info["status"] == "flagged":
                conflict_note = (
                    f"Agent Disagreement: Trend Scout favors {best_sub or ev_topic} "
                    f"({trend_info['weekly_growth_pct']:+.1f}%/wk), but Campaign Auditor flagged "
                    f"{'; '.join(audit_info['flags'])}. Coordinator down-weighted trust to {audit_info['trust_score']}."
                )

            effective_views = p_med * fit * trend_mult * audit_info["trust_score"]
            price = int(c["simulated_price_inr"])
            roi_score = effective_views / max(1, price)

            hist_n = int(c["pre_cutoff_posts"])
            spread_ratio = p_high / max(1, p_low)
            if hist_n < 12:
                uncertainty_note = f"Less sure about reach (only {hist_n} pre-cutoff posts observed)."
            elif spread_ratio > 12:
                uncertainty_note = f"Wide 80% range ({p_low:,}–{p_high:,}) due to past post variance."
            else:
                uncertainty_note = f"80% range ({p_low:,}–{p_high:,}) grounded in {hist_n} prior posts."

            topic_label = (best_sub or ev_topic).replace("_", " ")
            reason = (
                f"Predicted {p_med:,} day-7 views ({p_low:,}–{p_high:,}) on {topic_label} "
                f"({trend_info['status'].replace('_', ' ')}, {trend_info['weekly_growth_pct']:+.1f}%/wk; "
                f"matches {c['top_subtopics'].replace('|', ', ')}). {uncertainty_note}"
            )

            candidates.append({
                "creator_id": cid,
                "tier": c["tier"],
                "followers": int(c["followers_recorded_at_cutoff"]),
                "topic": ev_topic,
                "matched_subtopics": c["top_subtopics"],
                "format": str(batch["format_tag"].iloc[idx]),
                "simulated_price_inr": price,
                "pred_low": p_low,
                "pred_median": p_med,
                "pred_high": p_high,
                "trend_status": trend_info["status"],
                "trend_growth_pct": trend_info["weekly_growth_pct"],
                "trust_score": audit_info["trust_score"],
                "audit_status": audit_info["status"],
                "audit_flags": audit_info["flags"],
                "conflict_note": conflict_note,
                "topic_fit": round(fit, 2),
                "roi_score": round(roi_score, 4),
                "reason": reason,
                "uncertainty_note": uncertainty_note,
            })

        # Sort by forced includes first, then ROI score
        candidates.sort(key=lambda x: (x["creator_id"] in include_set, x["roi_score"]), reverse=True)

        selected = []
        skipped_conflicts = []
        skipped_other = []
        spent = 0

        for cand in candidates:
            if cand["audit_status"] == "flagged" and cand["creator_id"] not in include_set:
                if cand["conflict_note"] or cand["topic_fit"] >= 1.15:
                    skipped_conflicts.append({
                        **cand,
                        "skip_reason": cand["conflict_note"] or "; ".join(cand["audit_flags"]),
                    })
                continue

            if spent + cand["simulated_price_inr"] <= budget and len(selected) < 25:
                selected.append(cand)
                spent += cand["simulated_price_inr"]
            elif cand["topic_fit"] >= 1.15 and len(skipped_other) < 6:
                skipped_other.append({
                    **cand,
                    "skip_reason": "Skipped due to budget ceiling or lower trust-adjusted views/₹ than selected picks.",
                })

        # Prioritize showing real agent disagreements first in trade-offs
        trade_offs = (skipped_conflicts[:4] + skipped_other)[:6]

        total_low = sum(c["pred_low"] for c in selected)
        total_med = sum(c["pred_median"] for c in selected)
        total_high = sum(c["pred_high"] for c in selected)

        return {
            "parsed_goal": parsed,
            "summary": {
                "budget_inr": budget,
                "allocated_inr": spent,
                "remaining_inr": budget - spent,
                "creators_backed": len(selected),
                "expected_views_low": total_low,
                "expected_views_median": total_med,
                "expected_views_high": total_high,
                "data_source": "Real day-7 TikTok post results (lingbow/tiktok-video-engagement-200k, 1,607 anonymized creators).",
                "simulated_label": "Only creator INR rate cards and campaign budgets are simulated; views, likes, comments, and followers are real.",
            },
            "recommendations": selected,
            "trade_offs_and_skipped": trade_offs,
            "what_could_prove_it_wrong": [
                "A small set of posts go viral (>1M views); quantile median predictions focus on reliable typical reach rather than lottery virality.",
                "If a fast-growing subtopic (e.g., sunscreen/skincare) saturates faster than the pre-cutoff trend slope.",
                "Creator campaign prices are simulated from follower count; actual brand negotiation fees will shift ROI.",
            ],
        }

    def _lookup_creator_details(self, cid: str, goal_text: str, budget: int) -> dict | None:
        if cid not in set(self.creators_df["creator_id"]):
            return None
        c = self.creators_df[self.creators_df["creator_id"] == cid].iloc[0]
        snap = self.latest_snapshot.loc[[cid]].copy()
        pred = self.intel.predict_interval(snap)
        audit = self.auditor.audit_creator(cid)
        trend = self.trend.get_topic_forecast(c["primary_topic"])
        return {
            "creator_id": cid,
            "tier": c["tier"],
            "followers": int(c["followers_recorded_at_cutoff"]),
            "primary_topic": c["primary_topic"],
            "subtopics": c["top_subtopics"],
            "simulated_price_inr": int(c["simulated_price_inr"]),
            "pred_low": int(pred["pred_low"].iloc[0]),
            "pred_median": int(pred["pred_median"].iloc[0]),
            "pred_high": int(pred["pred_high"].iloc[0]),
            "audit": audit,
            "trend": trend,
        }

    def handle_pushback(
        self,
        current_goal: str,
        current_budget: int,
        message: str,
        exclude_creators: list[str] | None = None,
        include_creators: list[str] | None = None,
    ) -> dict:
        msg = message.lower()
        excl = list(exclude_creators or [])
        incl = list(include_creators or [])

        cid_match = re.search(r"creator[_\s-]?(\d{1,4})", msg)
        target_cid = f"Creator_{int(cid_match.group(1)):04d}" if cid_match else None

        # 1. "Why not Creator_XXXX?"
        if target_cid and ("why not" in msg or "explain" in msg or "why skip" in msg):
            info = self._lookup_creator_details(target_cid, current_goal, current_budget)
            plan = self.generate_plan(current_goal, current_budget, excl, incl)
            if not info:
                return {"action": "explanation", "reply": f"{target_cid} was not found in the 1,607 active anonymized creators.", "plan": plan, "exclude_creators": excl, "include_creators": incl}

            flags = "; ".join(info["audit"]["flags"]) if info["audit"]["flags"] else "No audit flags"
            in_plan = any(r["creator_id"] == target_cid for r in plan["recommendations"])
            status_txt = "is already in your current plan" if in_plan else "was skipped in favor of higher trust-adjusted views/₹"
            reply = (
                f"{target_cid} ({info['tier']}, {info['followers']:,} followers, topics: {info['subtopics'].replace('|', ', ')}) "
                f"{status_txt}. Influencer Intel predicts {info['pred_median']:,} day-7 views "
                f"({info['pred_low']:,}–{info['pred_high']:,}) at ₹{info['simulated_price_inr']:,} (sim). "
                f"Campaign Auditor trust score: {info['audit']['trust_score']} ({flags})."
            )
            return {"action": "explanation", "reply": reply, "plan": plan, "exclude_creators": excl, "include_creators": incl}

        # 2. Remove / swap out a creator
        if target_cid and any(k in msg for k in ["remove", "drop", "exclude", "swap out", "not "]):
            if target_cid not in excl:
                excl.append(target_cid)
            if target_cid in incl:
                incl.remove(target_cid)
            updated = self.generate_plan(current_goal, current_budget, excl, incl)
            return {
                "action": "plan_updated",
                "reply": f"Removed {target_cid} and re-optimized ₹{updated['summary']['budget_inr']:,}: now backing {updated['summary']['creators_backed']} creators ({updated['summary']['expected_views_median']:,} expected median views).",
                "plan": updated,
                "exclude_creators": excl,
                "include_creators": incl,
            }

        # 3. Force include a creator
        if target_cid and any(k in msg for k in ["include", "add", "back ", "keep "]):
            if target_cid not in incl:
                incl.append(target_cid)
            if target_cid in excl:
                excl.remove(target_cid)
            updated = self.generate_plan(current_goal, current_budget, excl, incl)
            return {
                "action": "plan_updated",
                "reply": f"Included {target_cid} and re-optimized ₹{updated['summary']['budget_inr']:,}: now backing {updated['summary']['creators_backed']} creators ({updated['summary']['expected_views_median']:,} expected median views).",
                "plan": updated,
                "exclude_creators": excl,
                "include_creators": incl,
            }

        # 4. Budget or goal modification
        lakh_match = re.search(r"(\d+(?:\.\d+)?)\s*(?:lakh|lac|l\b)", msg)
        num_match = re.search(r"₹\s*(\d[\d,]{3,})|\b(\d[\d,]{4,})\b", msg)
        new_budget = current_budget
        if lakh_match:
            new_budget = int(float(lakh_match.group(1)) * 100_000)
        elif num_match:
            raw = num_match.group(1) or num_match.group(2)
            new_budget = int(raw.replace(",", ""))

        new_goal = current_goal
        if any(w in msg for w in ["tutorial", "review", "grwm", "college", "skincare", "sunscreen", "micro", "macro", "fitness", "cooking", "tech", "budget"]):
            new_goal = f"{current_goal}. {message}"

        updated_plan = self.generate_plan(new_goal, new_budget, excl, incl)
        return {
            "action": "plan_updated",
            "reply": (
                f"Updated plan for ₹{new_budget:,}: backing {updated_plan['summary']['creators_backed']} creators "
                f"for {updated_plan['summary']['expected_views_median']:,} expected median day-7 views "
                f"(80% range: {updated_plan['summary']['expected_views_low']:,}–{updated_plan['summary']['expected_views_high']:,})."
            ),
            "plan": updated_plan,
            "updated_goal": new_goal,
            "exclude_creators": excl,
            "include_creators": incl,
        }
