"""
Multi-agent coordinator for Spend It Right.
Combines Trend Scout, Influencer Intel (trained ML), and Campaign Auditor
into one unified, explainable spending plan that adapts to plain-language pushback.
"""
from __future__ import annotations

import re
import pandas as pd

from backend.data_pipeline import CUTOFF_DATE, TOPICS, generate_dataset
from backend.models import (
    InfluencerIntelModel,
    TrendScoutModel,
    CampaignAuditorModel,
    build_causal_features,
)


class SpendItRightEngine:
    def __init__(self):
        self.creators_df, self.posts_df = generate_dataset(seed=42)
        self.feat_df = build_causal_features(self.posts_df, self.creators_df)
        self.train_df = self.feat_df[self.feat_df["post_date"] < CUTOFF_DATE].copy()

        self.intel = InfluencerIntelModel()
        self.intel.fit(self.train_df)

        self.trend = TrendScoutModel()
        self.trend.fit(self.train_df)

        self.auditor = CampaignAuditorModel()
        self.auditor.fit(self.train_df)

        # Latest known pre-cutoff snapshot per creator
        self.latest_snapshot = (
            self.train_df.sort_values("post_date")
            .groupby("creator_id")
            .tail(1)
            .set_index("creator_id")
        )

    def parse_goal(self, goal_text: str, explicit_budget: int | None = None) -> dict:
        text = goal_text.lower()
        # Extract budget if mentioned in text (e.g. "10 lakh", "6,00,000", "500000")
        budget = explicit_budget or 1_000_000
        lakh_match = re.search(r"(\d+(?:\.\d+)?)\s*lakh", text)
        num_match = re.search(r"₹?\s*(\d[\d,]{4,})", text)
        if explicit_budget is None:
            if lakh_match:
                budget = int(float(lakh_match.group(1)) * 100_000)
            elif num_match:
                budget = int(num_match.group(1).replace(",", ""))

        # Infer relevant topics
        inferred_topics = []
        if any(k in text for k in ["sunscreen", "spf", "skincare", "skin", "glow"]):
            inferred_topics.extend(["sunscreen_review", "skincare_routine", "dermatology_myths"])
        if any(k in text for k in ["college", "student", "hostel", "campus", "budget"]):
            inferred_topics.extend(["college_grwm", "budget_beauty", "hostel_hacks"])
        if any(k in text for k in ["fitness", "gym", "protein", "workout"]):
            inferred_topics.append("fitness_recovery")
        if any(k in text for k in ["tech", "laptop", "desk", "setup"]):
            inferred_topics.append("tech_desk_setup")

        if not inferred_topics:
            inferred_topics = ["sunscreen_review", "skincare_routine", "college_grwm"]
        inferred_topics = list(dict.fromkeys(inferred_topics))

        preferred_format = "tutorial" if "tutorial" in text else ("review" if "review" in text else "tutorial")
        return {
            "goal_text": goal_text,
            "budget_inr": budget,
            "inferred_topics": inferred_topics,
            "preferred_format": preferred_format,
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
        target_topics = parsed["inferred_topics"]
        exclude_set = set(exclude_creators or [])
        include_set = set(include_creators or [])

        candidates = []
        for _, c in self.creators_df.iterrows():
            cid = c["creator_id"]
            if cid in exclude_set:
                continue

            snap = self.latest_snapshot.loc[cid].copy()
            # Score creator on their best matching topic or primary topic
            eval_topic = c["primary_topic"] if c["primary_topic"] in target_topics else (
                c["secondary_topic"] if c["secondary_topic"] in target_topics else c["primary_topic"]
            )
            snap["topic"] = eval_topic
            snap["format"] = parsed["preferred_format"] if c["preferred_format"] == parsed["preferred_format"] else c["preferred_format"]

            pred_df = self.intel.predict_interval(pd.DataFrame([snap]))
            p_low = int(pred_df["pred_low"].iloc[0])
            p_med = int(pred_df["pred_median"].iloc[0])
            p_high = int(pred_df["pred_high"].iloc[0])

            trend_info = self.trend.get_topic_forecast(eval_topic)
            audit_info = self.auditor.audit_creator(cid)

            topic_fit = 1.25 if eval_topic in target_topics else 0.70
            trend_mult = 1.0 + max(-0.2, min(0.35, trend_info["weekly_growth_pct"] / 15.0))

            # Conflict resolution: if Trend Scout is bullish but Campaign Auditor flags suspicious patterns
            conflict_note = None
            if trend_info["status"] in ("fast_growing", "growing") and audit_info["status"] == "flagged":
                conflict_note = (
                    f"Agent Disagreement: Trend Scout likes {eval_topic} (+{trend_info['weekly_growth_pct']}%/wk), "
                    f"but Campaign Auditor flagged suspicious patterns ({'; '.join(audit_info['flags'])}). "
                    f"Coordinator penalized trust weight to {audit_info['trust_score']}."
                )

            effective_views = p_med * topic_fit * trend_mult * audit_info["trust_score"]
            price = int(c["simulated_price_inr"])
            roi_score = effective_views / max(1, price)

            hist_posts = int(snap["hist_post_count"]) + 1
            uncertainty_note = (
                f"Less sure about reach (only {hist_posts} prior posts observed)."
                if hist_posts < 10
                else f"80% range based on {hist_posts} prior posts."
            )

            reason = (
                f"Predicted {p_med:,} views ({p_low:,}–{p_high:,}) on {eval_topic.replace('_', ' ')} "
                f"({trend_info['status'].replace('_', ' ')}, {trend_info['weekly_growth_pct']:+.1f}%/wk). "
                f"{uncertainty_note}"
            )

            candidates.append({
                "creator_id": cid,
                "tier": c["tier"],
                "topic": eval_topic,
                "format": snap["format"],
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
                "roi_score": round(roi_score, 4),
                "reason": reason,
                "uncertainty_note": uncertainty_note,
            })

        # Sort by ROI score, prioritizing forced includes first
        candidates.sort(key=lambda x: (x["creator_id"] in include_set, x["roi_score"]), reverse=True)

        selected = []
        skipped = []
        spent = 0

        for cand in candidates:
            if cand["audit_status"] == "flagged" and cand["creator_id"] not in include_set:
                skipped.append({**cand, "skip_reason": cand["conflict_note"] or "Flagged by Campaign Auditor"})
                continue
            if spent + cand["simulated_price_inr"] <= budget:
                selected.append(cand)
                spent += cand["simulated_price_inr"]
            else:
                skipped.append({**cand, "skip_reason": "Exceeds remaining budget or lower ROI than selected picks"})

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
                "simulated_label": "Creator prices and campaign budgets are simulated; view predictions come from the trained Influencer Intel model.",
            },
            "recommendations": selected,
            "trade_offs_and_skipped": skipped[:6],
            "what_could_prove_it_wrong": [
                "If a fast-growing topic (e.g., sunscreen_review) saturates earlier than the 3-week rolling trend.",
                "If creators with <10 prior posts experience higher variance than historical intervals.",
                "Simulated pricing is fixed per post; real creator negotiations may shift ROI.",
            ],
        }

    def handle_pushback(self, current_goal: str, current_budget: int, message: str) -> dict:
        msg = message.lower()
        # Check for "why not Creator_XXX"
        cid_match = re.search(r"creator[_\s-]?(\d{1,3})", msg)
        if ("why not" in msg or "explain" in msg) and cid_match:
            cid = f"Creator_{int(cid_match.group(1)):03d}"
            plan = self.generate_plan(current_goal, current_budget)
            for item in plan["trade_offs_and_skipped"]:
                if item["creator_id"] == cid:
                    return {
                        "action": "explanation",
                        "reply": f"**{cid}** was skipped: {item['skip_reason']}. Predicted views: {item['pred_median']:,} at ₹{item['simulated_price_inr']:,} (Trust: {item['trust_score']}).",
                        "plan": plan,
                    }
            return {
                "action": "explanation",
                "reply": f"**{cid}** is already in your plan or did not rank in the top trade-offs for this budget.",
                "plan": plan,
            }

        # Check for budget change
        lakh_match = re.search(r"(\d+(?:\.\d+)?)\s*lakh", msg)
        num_match = re.search(r"₹?\s*(\d[\d,]{4,})", msg)
        new_budget = current_budget
        if lakh_match:
            new_budget = int(float(lakh_match.group(1)) * 100_000)
        elif num_match:
            new_budget = int(num_match.group(1).replace(",", ""))

        new_goal = current_goal
        if any(w in msg for w in ["tutorial", "review", "college", "hostel", "skincare", "sunscreen"]):
            new_goal = f"{current_goal}. {message}"

        updated_plan = self.generate_plan(new_goal, new_budget)
        return {
            "action": "plan_updated",
            "reply": f"Updated plan for ₹{new_budget:,}: backing {updated_plan['summary']['creators_backed']} creators with {updated_plan['summary']['expected_views_median']:,} expected median views.",
            "plan": updated_plan,
        }
