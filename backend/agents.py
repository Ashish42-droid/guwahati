"""
Multi-agent coordinator for Spend It Right backed by 1,607 real TikTok creators
and 199,000 real day-7 posts (lingbow/tiktok-video-engagement-200k).
Combines Trend Scout, Influencer Intel (trained CQR-Quantile ML), and Campaign Auditor
into one unified, explainable, fast (<100ms) spending plan.
"""
from __future__ import annotations

import json
import re
import numpy as np
import pandas as pd

from backend.data_pipeline import CUTOFF_DATE, FORMATS, TOPICS, SUBTOPICS, load_dataset
from backend.env import call_gemini_generate, call_gemini_json, get_gemini_api_key
from backend.models import (
    InfluencerIntelModel,
    TrendScoutModel,
    CampaignAuditorModel,
    build_causal_features,
)

_FIRST_NAMES = (
    "Aarav", "Ananya", "Rohan", "Priya", "Kabir", "Meera", "Vikram", "Neha",
    "Ishaan", "Sanya", "Arjun", "Diya", "Vivaan", "Kavya", "Aditya", "Riya",
    "Siddharth", "Nisha", "Dev", "Tanvi", "Karan", "Pooja", "Nikhil", "Shreya",
    "Pranav", "Aditi", "Rahul", "Sneha", "Yash", "Tanya", "Manav", "Zoya",
    "Kunal", "Aisha", "Varun", "Simran", "Harsh", "Mansi", "Rishi", "Nandini",
    "Maya", "Liam", "Chloe", "Noah", "Elena", "Ethan", "Zara", "Lucas",
    "Hana", "Mila", "Owen", "Aria", "Caleb", "Nora", "Jude", "Kira",
    "Leo", "Tara", "Ezra", "Sora", "Kai", "Luna", "Axel", "Sia",
)

_LAST_NAMES = (
    "Sharma", "Mehta", "Kapoor", "Verma", "Nair", "Patel", "Iyer", "Rao",
    "Kulkarni", "Joshi", "Malhotra", "Gupta", "Singh", "Desai", "Menon", "Bhatia",
    "Chopra", "Khanna", "Bansal", "Reddy", "Pillai", "Bose", "Sen", "Dutta",
    "Agarwal", "Chauhan", "Tiwari", "Mishra", "Saxena", "Kaur", "Gill", "Sethi",
    "Sood", "Arora", "Tandon", "Vohra", "Gokhale", "Kamat", "Hegde", "Shetty",
    "Chawla", "Bhatt", "Shukla", "Dubey", "Pandey", "Rastogi", "Bajaj", "Mittal",
    "Goel", "Mahajan", "Kohli", "Sarin", "Luthra", "Oberoi", "Nanda", "Thakur",
    "Solanki", "Parekh", "Dalal", "Kothari", "Dhingra", "Bakshi", "Ahluwalia", "Talwar",
)


_TOPIC_LABELS = {
    "Beauty_Fashion": "Beauty & Fashion",
    "Shopping_Products": "Shopping & Finds",
    "Life_hacks_Personal_growth": "Everyday Tips",
    "Lifestyle": "Lifestyle",
    "Sports_Fitness": "Fitness & Sports",
    "Cooking_Food": "Food & Recipes",
    "Dance_Music": "Music & Dance",
    "Movies_TV_Books": "Movies & Books",
    "Others": "General",
}

_TIER_LABELS = {
    "nano": "starter creator",
    "micro": "small creator",
    "mid": "growing creator",
    "macro": "big creator",
}


def _humanize_topic(topic: str) -> str:
    return _TOPIC_LABELS.get(topic, str(topic).replace("_", " "))


def _humanize_tier(tier: str) -> str:
    return _TIER_LABELS.get(str(tier).lower(), str(tier))


def _humanize_flag(flag: str) -> str:
    text = str(flag or "").strip()
    if not text:
        return ""
    if "Lots of likes but very few comments" in text or "Skewed engagement" in text:
        return "Unusually high likes with very few comments. Check recent comments for real buyers before paying."
    if "Much higher likes and comments than usual" in text:
        return "Reactions are much higher than normal. Glance at recent posts before booking."
    if "spread score" in text or "log-view std" in text or "Highly volatile reach" in text:
        return "Hit-or-miss views: some videos stay quiet while a few spike high. Best paired with steadier creators."
    if "How often they post ads" in text:
        m = re.search(r"(\d+)%", text)
        if m:
            out_of_10 = max(1, round(int(m.group(1)) / 10))
            return f"Posts lots of paid ads (about {out_of_10} in 10 videos are sponsored), so shoppers may scroll past."
        return "Posts lots of paid ads, so shoppers may scroll past."
    if "Share of posts that appear AI-made" in text:
        m = re.search(r"(\d+)%", text)
        if m:
            out_of_10 = max(1, round(int(m.group(1)) / 10))
            return f"Uses lots of AI-made clips (about {out_of_10} in 10 posts), which may feel less personal for buyers."
        return "Uses lots of AI-made clips, which may feel less personal for buyers."
    return text


def _reliability_label(trust_score: float, status: str) -> str:
    if status == "flagged" or trust_score < 0.70:
        return "needs_review"
    if trust_score < 0.90:
        return "check_first"
    return "reliable"


def get_fake_creator_name(creator_id: str) -> str:
    """Deterministically maps each anonymized Creator_XXXX ID to a unique synthetic display name."""
    m = re.search(r"(\d+)", str(creator_id))
    if not m:
        return str(creator_id)
    idx = (int(m.group(1)) - 1) % (len(_FIRST_NAMES) * len(_LAST_NAMES))
    r = idx % len(_FIRST_NAMES)
    q = idx // len(_FIRST_NAMES)
    f_idx = (r * 19 + 7) % len(_FIRST_NAMES)
    l_idx = (q + r * 17 + 11) % len(_LAST_NAMES)
    return f"{_FIRST_NAMES[f_idx]} {_LAST_NAMES[l_idx]}"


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
        self._creator_topic_shares = self._build_creator_topic_shares()
        self._ensure_fast_cache()

    def _build_creator_topic_shares(self) -> pd.DataFrame:
        tc = (
            self.train_df.groupby(["creator_id", "topic"], observed=True)
            .size()
            .unstack(fill_value=0)
        )
        return tc.div(tc.sum(axis=1).clip(lower=1), axis=0)

    def _get_creator_topic_shares(self) -> pd.DataFrame:
        # Lazy fallback when loaded from an older engine_bundle.joblib
        if not hasattr(self, "_creator_topic_shares"):
            if getattr(self, "train_df", None) is None:
                creators_df, posts_df = load_dataset()
                feat_df = build_causal_features(posts_df, creators_df)
                self.train_df = feat_df[feat_df["post_date"] < CUTOFF_DATE].copy()
            self._creator_topic_shares = self._build_creator_topic_shares()
        return self._creator_topic_shares

    def _ensure_fast_cache(self, warm_all_formats: bool = False) -> None:
        if not hasattr(self, "_fast_cache"):
            topic_shares_df = self._get_creator_topic_shares()
            topic_cols = list(topic_shares_df.columns)
            topic_shares_map = {
                cid: dict(zip(topic_cols, row_vals))
                for cid, row_vals in zip(topic_shares_df.index, topic_shares_df.to_numpy(dtype=float))
            }

            cids = self.creators_df["creator_id"].tolist()
            base_batch = self.latest_snapshot.loc[cids].reset_index()
            r5 = self.recent5_stats.loc[cids].reset_index()
            base_batch["hist_recent3_log_views"] = r5["recent5_avg_log"].to_numpy()
            base_batch["topic"] = pd.Categorical(
                self.creators_df["primary_topic"].tolist(),
                categories=self.intel.topic_categories,
            )

            records = self.creators_df.to_dict("records")
            name_to_cid = {}
            for rec in records:
                subs = rec["top_subtopics"]
                rec["_sub_set"] = set(subs.split("|")) if subs != "general" else set()
                rec["_audit"] = self.auditor.audit_creator(rec["creator_id"])
                rec["_t_shares"] = topic_shares_map.get(rec["creator_id"])
                cname = get_fake_creator_name(rec["creator_id"])
                rec["_display_name"] = cname
                name_to_cid[cname.lower()] = rec["creator_id"]

            escaped_names = sorted((re.escape(n) for n in name_to_cid), key=len, reverse=True)
            name_regex = re.compile(r"\b(" + "|".join(escaped_names) + r")\b", re.IGNORECASE) if escaped_names else None

            self._fast_cache = {
                "records": records,
                "base_batch": base_batch,
                "cid_to_pos": {cid: idx for idx, cid in enumerate(cids)},
                "name_to_cid": name_to_cid,
                "name_regex": name_regex,
                "pred_by_format": {},
            }

        if warm_all_formats:
            for fmt in FORMATS:
                self._get_predictions_for_format(fmt)

    def _get_predictions_for_format(self, pref_format: str) -> tuple[np.ndarray, np.ndarray, np.ndarray]:
        self._ensure_fast_cache()
        cache = self._fast_cache
        pred_map = cache.setdefault("pred_by_format", {})
        cache_key = (pref_format, id(self.intel))
        cached = pred_map.get(cache_key)
        if cached is not None:
            return cached

        batch = cache["base_batch"].copy()
        records = cache["records"]
        if pref_format != "general":
            fmt_col = [pref_format] * len(records)
        else:
            fmt_col = [r["preferred_format"] for r in records]
        batch["format_tag"] = pd.Categorical(fmt_col, categories=self.intel.format_categories)
        preds = self.intel.predict_interval(batch)
        arrays = (
            preds["pred_low"].to_numpy(copy=True),
            preds["pred_median"].to_numpy(copy=True),
            preds["pred_high"].to_numpy(copy=True),
        )
        pred_map[cache_key] = arrays
        return arrays

    def make_runtime_copy(self) -> "SpendItRightEngine":
        """Returns a lightweight runtime clone with heavy 199k-row training tables removed."""
        self._ensure_fast_cache(warm_all_formats=True)
        clone = object.__new__(SpendItRightEngine)
        for attr in (
            "creators_df",
            "intel",
            "trend",
            "auditor",
            "latest_snapshot",
            "recent5_stats",
            "_creator_topic_shares",
            "_fast_cache",
        ):
            setattr(clone, attr, getattr(self, attr))
        clone.total_posts = (
            int(len(self.posts_df))
            if getattr(self, "posts_df", None) is not None
            else int(getattr(self, "total_posts", 0))
        )
        clone.posts_df = None
        clone.feat_df = None
        clone.train_df = None
        return clone

    def _get_creator_name(self, creator_id: str) -> str:
        return get_fake_creator_name(creator_id)

    def _normalize_creator_mentions(self, text: str) -> str:
        """Replaces synthetic creator display names with their canonical Creator_XXXX IDs for parsing."""
        self._ensure_fast_cache()
        name_regex = self._fast_cache.get("name_regex")
        name_to_cid = self._fast_cache.get("name_to_cid") or {}
        if not name_regex:
            # Handle bundles loaded from before name_regex existed
            records = self._fast_cache.get("records") or []
            name_to_cid = {get_fake_creator_name(r["creator_id"]).lower(): r["creator_id"] for r in records}
            escaped = sorted((re.escape(n) for n in name_to_cid), key=len, reverse=True)
            name_regex = re.compile(r"\b(" + "|".join(escaped) + r")\b", re.IGNORECASE) if escaped else None
            self._fast_cache["name_to_cid"] = name_to_cid
            self._fast_cache["name_regex"] = name_regex
        if not name_regex:
            return text
        return name_regex.sub(lambda m: name_to_cid.get(m.group(1).lower(), m.group(0)), text)

    @staticmethod
    def _extract_budget(text: str) -> int | None:
        clean = re.sub(r"creator[_\s-]?\d{1,4}", " ", text.lower())
        crore_match = re.search(r"(\d+(?:\.\d+)?)\s*(?:crores?|crs?)\b", clean)
        if crore_match:
            return int(round(float(crore_match.group(1)) * 10_000_000))
        lakh_match = re.search(r"(\d+(?:\.\d+)?)\s*(?:lakh|lac|l\b)", clean)
        if lakh_match:
            return int(round(float(lakh_match.group(1)) * 100_000))
        k_match = re.search(
            r"(?:₹\s*|budget(?:\s+(?:is|of|to|=|:))?\s+|cut(?:\s+(?:the\s+)?budget)?\s+to\s+|set(?:\s+(?:the\s+)?budget)?\s+to\s+|to\s+)(\d+(?:\.\d+)?)\s*k\b",
            clean,
        )
        if k_match:
            return int(round(float(k_match.group(1)) * 1_000))
        rupee_match = re.search(r"₹\s*(\d[\d,]{2,})", clean)
        if rupee_match:
            return int(rupee_match.group(1).replace(",", ""))
        num_match = re.search(r"\b(\d[\d,]{3,})\b", clean)
        if num_match:
            val = int(num_match.group(1).replace(",", ""))
            if val not in (2024, 2025, 2026):
                return val
        zero_match = re.search(
            r"(?:₹|\brs\.?|\binr)\s*0+(?:\.0+)?\b"
            r"|\b0+(?:\.0+)?\s*(?:rupees?|rs\.?|inr)\b"
            r"|\b(?:zero|no)\s+budget\b"
            r"|\bbudget(?:\s+(?:is|of|to|=|:|at))?\s+0+(?:\.0+)?\b",
            clean,
        )
        if zero_match:
            return 0
        return None

    def _gemini_parse_goal(
        self,
        goal_text: str,
        *,
        explicit_budget: int | None,
        has_budget: bool,
        matched_topics_directly: bool,
        matched_subtopics_directly: bool,
        det_format_matched: bool,
        det_tier_matched: bool,
    ) -> tuple[dict | None, str]:
        if not get_gemini_api_key():
            return None, ""

        prompt = (
            "Classify this influencer campaign brief into structured fields using ONLY the allowed values.\n"
            f"Allowed topics: {json.dumps(TOPICS)}\n"
            f"Allowed subtopics: {json.dumps(SUBTOPICS)}\n"
            f"Allowed formats: {json.dumps(FORMATS)}\n"
            'Allowed tier_preference: ["only_micro", "only_nano", "only_macro", "micro_nano", "macro_mid", null]\n\n'
            f"Campaign brief: {goal_text}\n\n"
            "Return ONLY a JSON object with keys:\n"
            '- "topics": array of 1-3 items from Allowed topics\n'
            '- "subtopics": array of 0-5 items from Allowed subtopics\n'
            '- "preferred_format": one of Allowed formats\n'
            '- "tier_preference": one of Allowed tier_preference\n'
            '- "budget_inr": integer INR if explicitly stated (e.g. "five lakh" -> 500000) else null\n'
            '- "clarifying_question": short string ONLY if brief is very vague and missing target audience/budget, else null'
        )
        parsed, err, model = call_gemini_json(
            prompt,
            temperature=0.0,
            timeout=5.0,
            retries=0,
        )
        if err or not isinstance(parsed, dict):
            return None, ""

        valid_topics = [t for t in (parsed.get("topics") or []) if t in TOPICS]
        valid_subs = [s for s in (parsed.get("subtopics") or []) if s in SUBTOPICS]
        fmt = parsed.get("preferred_format") if parsed.get("preferred_format") in FORMATS else None
        allowed_tiers = {"only_micro", "only_nano", "only_macro", "micro_nano", "macro_mid"}
        tier = parsed.get("tier_preference") if parsed.get("tier_preference") in allowed_tiers else None

        inferred_budget = None
        raw_b = parsed.get("budget_inr")
        if explicit_budget is None and not has_budget and isinstance(raw_b, (int, float)) and raw_b >= 1_000:
            inferred_budget = int(raw_b)

        clarify = parsed.get("clarifying_question")
        if not isinstance(clarify, str) or not clarify.strip():
            clarify = None

        return {
            "topics": valid_topics,
            "subtopics": valid_subs,
            "preferred_format": fmt if not det_format_matched else None,
            "tier_preference": tier if not det_tier_matched else None,
            "budget_inr": inferred_budget,
            "clarifying_question": clarify,
            "replace_default_topics": not matched_topics_directly and bool(valid_topics),
            "replace_default_subtopics": not matched_subtopics_directly and bool(valid_subs),
        }, model

    def parse_goal(
        self,
        goal_text: str,
        explicit_budget: int | None = None,
        use_gemini: bool = True,
    ) -> dict:
        text = goal_text.lower()

        # Budget extraction
        budget = explicit_budget
        has_budget = explicit_budget is not None
        if budget is None:
            extracted = self._extract_budget(text)
            if extracted is not None:
                budget = extracted
                has_budget = True
            else:
                budget = 1_000_000

        # Strip purely numeric budget phrases so "cut the budget to ₹6L" or "₹8L budget" doesn't imply the "budget" niche
        niche_text = re.sub(
            r"\b(?:cut|reduce|lower|increase|raise|set|change|update|make)?\s*(?:the\s+)?budget\s+(?:is|of|to|=|:|at)\s*[^.,;!?]+",
            " ",
            text,
        )
        niche_text = re.sub(
            r"(?:₹\s*[\d,]+(?:\.\d+)?(?:\s*(?:crores?|crs?|lakh|lac|l|k))?|\b\d+(?:\.\d+)?\s*(?:crores?|crs?|lakh|lac|l|k)\b|\b\d[\d,]{3,}\b|\b(?:zero|no))\s+budget\b",
            " ",
            niche_text,
        )

        # Map plain-language goal to real dataset topics & niche subtopics using word-boundary checks
        # so tokens like "ev"/"car"/"app" never collide with "review"/"skincare"/"apparel".
        def _has_any(kws: list[str]) -> bool:
            pat = r"\b(?:" + "|".join(re.escape(k) for k in kws) + r")\b"
            return bool(re.search(pat, niche_text))

        inferred_topics: list[str] = []
        inferred_subtopics: list[str] = []

        has_sunscreen = _has_any(["sunscreen", "sunscreens", "spf", "sunblock", "uv"])
        has_skincare = _has_any(["skincare", "skin care", "skin", "serum", "moisturizer", "moisturiser", "cleanser", "acne", "glow"])
        has_makeup = _has_any(["makeup", "make-up", "lipstick", "mascara", "foundation", "beauty", "cosmetic", "cosmetics", "hair", "haircare", "shampoo"])
        has_fashion = _has_any(["clothes", "clothing", "fashion", "apparel", "shoes", "shoe", "sneaker", "sneakers", "dress", "outfit", "outfits", "wear", "wardrobe", "jewelry", "jewellery", "accessories", "handbag", "bag", "watch"])
        has_fitness = _has_any(["fitness", "gym", "workout", "workouts", "protein", "health", "sport", "sports", "running", "runner", "recovery", "yoga", "athletic"])
        has_food = _has_any([
            "coffee", "espresso", "latte", "cafe", "tea", "matcha", "beverage", "beverages",
            "food", "snack", "snacks", "cook", "cooking", "recipe", "recipes", "kitchen",
            "meal", "meals", "chocolate", "dessert", "bakery", "nutrition",
        ]) or (_has_any(["drink", "drinks"]) and not has_fitness)
        has_ev_auto = _has_any([
            "ev", "evs", "electric car", "electric vehicle", "car", "cars", "auto", "automotive",
            "bike", "bikes", "motorcycle", "scooter", "suv", "vehicle", "vehicles", "sedan", "automobile",
        ])
        has_gaming = _has_any(["gaming", "gamer", "gamers", "esports", "console", "playstation", "xbox", "nintendo", "headset"])
        has_tech_device = _has_any([
            "smartphone", "smartphones", "phone", "phones", "mobile", "laptop", "laptops",
            "pc", "gadget", "gadgets", "tech", "technology", "tablet", "earbuds", "smartwatch",
            "camera", "electronics", "desk", "app", "software", "saas",
        ])
        has_music_dance = _has_any(["music", "dance", "song", "songs", "concert", "guitar", "piano", "audio", "speaker", "speakers"])
        has_entertainment = _has_any(["movie", "movies", "film", "tv", "show", "series", "book", "books", "novel", "anime", "cinema", "streaming", "podcast"])

        # Explicit lifestyle / personal-growth cues only (never auto-appended on unrelated products)
        has_college = _has_any(["college", "student", "students", "campus", "hostel", "dorm", "university", "youth", "gen z"])
        has_lifestyle = _has_any(["lifestyle", "vlog", "vlogs", "daily life", "travel", "home decor", "interior"])
        has_productivity = _has_any(["productivity", "life hack", "life hacks", "lifehack", "personal growth", "habit", "habits", "study", "career", "self improvement", "tips"])

        # Put the most specific primary product topic FIRST.
        if has_sunscreen:
            inferred_topics.append("Beauty_Fashion")
            inferred_subtopics.extend(["sunscreen", "skincare", "beauty"])
        if has_skincare:
            inferred_topics.append("Beauty_Fashion")
            inferred_subtopics.extend(["skincare", "beauty"])
        if has_makeup:
            inferred_topics.append("Beauty_Fashion")
            inferred_subtopics.extend(["makeup", "beauty", "grwm"])
        if has_fashion:
            inferred_topics.append("Beauty_Fashion")
            inferred_subtopics.extend(["beauty", "grwm"])
        if has_fitness:
            inferred_topics.append("Sports_Fitness")
            inferred_subtopics.append("fitness")
        if has_food:
            inferred_topics.append("Cooking_Food")
            inferred_subtopics.append("cooking")
        if has_ev_auto:
            inferred_topics.extend(["Shopping_Products", "Others"])
            inferred_subtopics.extend(["tech", "review"])
        if has_gaming:
            inferred_topics.extend(["Shopping_Products", "Movies_TV_Books"])
            inferred_subtopics.extend(["tech", "review"])
        elif has_tech_device:
            inferred_topics.append("Shopping_Products")
            inferred_subtopics.extend(["tech", "review"])
        if has_music_dance:
            inferred_topics.append("Dance_Music")
        if has_entertainment:
            inferred_topics.append("Movies_TV_Books")

        # Secondary audience / context tags ONLY when explicitly requested
        if has_college:
            inferred_subtopics.append("college")
            if "Lifestyle" not in inferred_topics:
                inferred_topics.append("Lifestyle")
        if has_lifestyle and "Lifestyle" not in inferred_topics:
            inferred_topics.append("Lifestyle")
        if has_productivity and "Life_hacks_Personal_growth" not in inferred_topics:
            inferred_topics.append("Life_hacks_Personal_growth")

        if re.search(r"\b(?:budget|affordable|cheap|dupe|dupes)\b", niche_text):
            inferred_subtopics.append("budget")

        matched_topics_directly = bool(inferred_topics)
        matched_subtopics_directly = bool(inferred_subtopics)

        if not inferred_topics:
            inferred_topics = ["Beauty_Fashion", "Shopping_Products"]
        if not inferred_subtopics:
            inferred_subtopics = ["skincare", "review", "tutorial"]

        inferred_topics = list(dict.fromkeys(inferred_topics))
        inferred_subtopics = list(dict.fromkeys(inferred_subtopics))

        # Resolve latest format preference in text (so pushbacks override earlier settings)
        format_candidates = [
            (text.rfind("tutorial"), "tutorial"),
            (text.rfind("how to"), "tutorial"),
            (text.rfind("review"), "review"),
            (text.rfind("unbox"), "review"),
            (text.rfind("grwm"), "grwm"),
            (max(text.rfind("all format"), text.rfind("any format")), "general"),
        ]
        fmt_hits = [(pos, val) for pos, val in format_candidates if pos >= 0]
        preferred_format = max(fmt_hits, key=lambda x: x[0])[1] if fmt_hits else "general"

        # Resolve latest tier preference (including strict "only micro" / "only nano" / "only macro")
        tier_patterns = [
            (r"\b(?:only|strictly|just|exclusively)\s+(?:rising\s+)?micro\b|\bmicro(?:\s+creators?)?\s+only\b", "only_micro"),
            (r"\b(?:only|strictly|just|exclusively)\s+(?:rising\s+)?nano\b|\bnano(?:\s+creators?)?\s+only\b", "only_nano"),
            (r"\b(?:only|strictly|just|exclusively)\s+(?:big\s+)?macro\b|\bmacro(?:\s+creators?)?\s+only\b", "only_macro"),
            (r"\b(?:micro|rising|small|emerging)\b", "micro_nano"),
            (r"\b(?:macro|big|celebrity|large)\b", "macro_mid"),
            (r"\b(?:all\s+tiers?|any\s+tier)\b", "all"),
        ]
        best_tier_end = -1
        tier_pref = None
        for pat, val in tier_patterns:
            for m in re.finditer(pat, text):
                if m.end() > best_tier_end:
                    best_tier_end = m.end()
                    tier_pref = None if val == "all" else val

        # Detect if goal is too vague and would benefit from a clarifying question
        clarifying_question = None
        if len(goal_text.strip().split()) <= 4 and not has_budget:
            clarifying_question = (
                "I started with a beauty and lifestyle plan at ₹10,00,000 estimated spend. "
                "Tell me two things to make it fit you better: (1) what budget do you have in mind, and "
                "(2) who are you trying to reach, such as college students or a wider crowd?"
            )

        ai_mode = "deterministic"
        ai_model = None
        # Only invoke Gemini goal parsing when deterministic matching left gaps (unknown product/niche or word-based budget)
        needs_gemini_goal = (
            (not matched_topics_directly)
            or (not matched_subtopics_directly)
            or (not has_budget and len(goal_text.split()) > 4)
        )
        if use_gemini and needs_gemini_goal:
            gem_parsed, gem_model = self._gemini_parse_goal(
                goal_text,
                explicit_budget=explicit_budget,
                has_budget=has_budget,
                matched_topics_directly=matched_topics_directly,
                matched_subtopics_directly=matched_subtopics_directly,
                det_format_matched=bool(fmt_hits),
                det_tier_matched=best_tier_end >= 0,
            )
            if gem_parsed:
                ai_mode = "gemini"
                ai_model = gem_model or None
                if gem_parsed["replace_default_topics"]:
                    inferred_topics = gem_parsed["topics"]
                elif gem_parsed["topics"]:
                    inferred_topics = list(dict.fromkeys([*inferred_topics, *gem_parsed["topics"]]))

                if gem_parsed["replace_default_subtopics"]:
                    inferred_subtopics = gem_parsed["subtopics"]
                elif gem_parsed["subtopics"]:
                    inferred_subtopics = list(dict.fromkeys([*inferred_subtopics, *gem_parsed["subtopics"]]))

                if gem_parsed["preferred_format"]:
                    preferred_format = gem_parsed["preferred_format"]
                if gem_parsed["tier_preference"]:
                    tier_pref = gem_parsed["tier_preference"]
                if gem_parsed["budget_inr"] is not None:
                    budget = gem_parsed["budget_inr"]
                    has_budget = True
                if clarifying_question and gem_parsed["clarifying_question"]:
                    clarifying_question = gem_parsed["clarifying_question"]

        prefer_steady = bool(re.search(r"\b(?:safer|steadier|steady|consistent|reliable|lower\s+risk|low\s+risk)\b", text))

        return {
            "goal_text": goal_text,
            "budget_inr": budget,
            "inferred_topics": inferred_topics,
            "inferred_subtopics": inferred_subtopics,
            "preferred_format": preferred_format,
            "tier_preference": tier_pref,
            "prefer_steady": prefer_steady,
            "clarifying_question": clarifying_question,
            "ai_mode": ai_mode,
            "ai_model": ai_model,
        }

    def generate_plan(
        self,
        goal_text: str,
        budget_inr: int | None = None,
        exclude_creators: list[str] | None = None,
        include_creators: list[str] | None = None,
        use_gemini: bool = True,
    ) -> dict:
        parsed = self.parse_goal(goal_text, budget_inr, use_gemini=use_gemini)
        budget = parsed["budget_inr"]
        target_topics = set(parsed["inferred_topics"])
        target_subtopics = set(parsed["inferred_subtopics"])
        pref_format = parsed["preferred_format"]
        tier_pref = parsed["tier_preference"]
        prefer_steady = bool(parsed.get("prefer_steady", False))
        exclude_set = set(exclude_creators or [])
        include_set = set(include_creators or [])

        # Separate core domain niches from generic format/price modifiers
        modifier_pool = {"tutorial", "review", "budget", "grwm"}
        core_targets = target_subtopics - modifier_pool

        beauty_tags = {"makeup", "grwm", "skincare", "sunscreen", "beauty"}
        cooking_tags = {"cooking"}
        fitness_tags = {"fitness"}

        off_vertical_tags = set()
        if target_subtopics.isdisjoint(beauty_tags) and "Beauty_Fashion" not in target_topics:
            off_vertical_tags |= beauty_tags
        if target_subtopics.isdisjoint(cooking_tags) and "Cooking_Food" not in target_topics:
            off_vertical_tags |= cooking_tags
        if target_subtopics.isdisjoint(fitness_tags) and "Sports_Fitness" not in target_topics:
            off_vertical_tags |= fitness_tags

        self._ensure_fast_cache()
        cache = self._fast_cache
        records = cache["records"]
        base_batch = cache["base_batch"]

        # Filter out excluded creators and enforce strict tier constraints using pure list/index masks
        kept_indices = []
        kept_records = []
        for idx, rec in enumerate(records):
            cid = rec["creator_id"]
            if cid in exclude_set:
                continue
            if tier_pref == "only_micro" and rec["tier"] != "micro" and cid not in include_set:
                continue
            if tier_pref == "only_nano" and rec["tier"] != "nano" and cid not in include_set:
                continue
            if tier_pref == "only_macro" and rec["tier"] != "macro" and cid not in include_set:
                continue
            kept_indices.append(idx)
            kept_records.append(rec)

        if not kept_records:
            return {
                "parsed_goal": parsed,
                "summary": {
                    "budget_inr": budget,
                    "allocated_inr": 0,
                    "remaining_inr": budget,
                    "creators_backed": 0,
                    "expected_views_low": 0,
                    "expected_views_median": 0,
                    "expected_views_high": 0,
                    "min_eligible_price_inr": None,
                    "empty_state_message": (
                        f"No checked creators matched your request inside ₹{budget:,}. "
                        "Try allowing more creator sizes, adding back creators you removed, or raising your budget."
                    ),
                    "data_source": "Based on real short-form video creator data (1,607 anonymous profiles).",
                    "simulated_label": "Prices are rough estimates based on follower size — confirm actual quotes before booking. Creators are anonymized as Creator_XXXX IDs.",
                },
                "recommendations": [],
                "trade_offs_and_skipped": [],
                "what_could_prove_it_wrong": [
                    "A few videos can unexpectedly take off (1M+ views). Estimates focus on normal, repeatable posts rather than rare viral hits.",
                    "Trending product topics can cool down faster than past weeks suggest.",
                    "Creator prices are estimates from follower counts. Real quotes and negotiation can change which mix gives the best value.",
                ],
            }

        # Evaluate relevance & predict reach using creator's real primary topic and format
        core_topic = parsed["inferred_topics"][0] if parsed["inferred_topics"] else None
        secondary_topics = set(parsed["inferred_topics"][1:])
        mod_targets = target_subtopics & modifier_pool
        eval_topics = []
        best_subtopics = []
        topic_fit_scores = []
        pref_formats_col = []
        for rec in kept_records:
            c_topic = rec["primary_topic"]
            c_subs = rec["_sub_set"]
            core_overlap = c_subs & core_targets
            mod_overlap = c_subs & mod_targets
            irr_tags = c_subs & off_vertical_tags

            if c_topic == core_topic:
                # Primary topic matches campaign's core product topic
                if len(core_overlap) >= 2:
                    fit = 1.85
                elif len(core_overlap) == 1:
                    fit = 1.65
                else:
                    fit = 1.35
                best_sub = sorted(core_overlap or mod_overlap)[0] if (core_overlap or mod_overlap) else None
                # Gentle tie-breaker for noisy off-vertical dataset tags on core-topic creators
                if irr_tags:
                    fit *= 0.85 ** len(irr_tags)
            elif c_topic in secondary_topics:
                # Secondary topic match only
                fit = 0.95
                best_sub = sorted(core_overlap or mod_overlap)[0] if (core_overlap or mod_overlap) else None
                if irr_tags:
                    fit *= 0.58 ** len(irr_tags)
            else:
                # Unrelated primary topic (e.g., Life_hacks_Personal_growth on sunscreen or EV car):
                # heavily penalize so generic high-view creators cannot hijack unrelated campaigns.
                fit = 0.25
                best_sub = None

            # Prefer creators whose recent posts are predominantly English when query is in English
            if rec["english_ratio"] < 0.3:
                fit *= 0.65

            if tier_pref == "micro_nano":
                fit *= 2.20 if rec["tier"] in ("nano", "micro") else 0.25
            elif tier_pref == "macro_mid":
                fit *= 1.80 if rec["tier"] in ("mid", "macro") else 0.45

            eval_topics.append(c_topic)
            best_subtopics.append(best_sub)
            topic_fit_scores.append(fit)
            pref_formats_col.append(pref_format if pref_format != "general" else rec["preferred_format"])

        # Use precomputed quantile intervals from the trained Influencer Intel model
        all_low, all_med, all_high = self._get_predictions_for_format(pref_format)
        if len(kept_indices) == len(records):
            p_low_arr, p_med_arr, p_high_arr = all_low, all_med, all_high
        else:
            p_low_arr = all_low[kept_indices]
            p_med_arr = all_med[kept_indices]
            p_high_arr = all_high[kept_indices]

        candidates = []
        trend_lookup = self.trend.get_topic_forecast
        for c, p_low_v, p_med_v, p_high_v, ev_topic, best_sub, fit, fmt_str in zip(
            kept_records,
            p_low_arr,
            p_med_arr,
            p_high_arr,
            eval_topics,
            best_subtopics,
            topic_fit_scores,
            pref_formats_col,
        ):
            cid = c["creator_id"]
            cname = c.get("_display_name") or get_fake_creator_name(cid)
            p_low = int(p_low_v)
            p_med = int(p_med_v)
            p_high = int(p_high_v)

            trend_info = trend_lookup(ev_topic, best_sub)
            audit_info = c["_audit"]
            clean_flags = [_humanize_flag(f) for f in (audit_info.get("flags") or []) if f]
            rel_key = _reliability_label(float(audit_info["trust_score"]), audit_info["status"])

            trend_mult = 1.0 + max(-0.15, min(0.30, trend_info["weekly_growth_pct"] / 15.0))
            topic_label = _humanize_topic(ev_topic) if not best_sub else best_sub.replace("_", " ")
            conflict_note = None
            if trend_info["status"] in ("fast_growing", "growing") and audit_info["status"] == "flagged":
                conflict_note = (
                    f"Posts in rising {topic_label} ({trend_info['weekly_growth_pct']:+.1f}% a week), "
                    f"but we held them back: {' '.join(clean_flags)}"
                )

            spread_ratio = p_high / max(1, p_low)
            steady_mult = 1.0
            if prefer_steady:
                if audit_info["trust_score"] < 0.90:
                    steady_mult *= 0.60
                if spread_ratio > 15:
                    steady_mult *= 0.55
                elif spread_ratio <= 6:
                    steady_mult *= 1.25

            effective_views = p_med * fit * trend_mult * audit_info["trust_score"] * steady_mult
            price = int(c["simulated_price_inr"])
            roi_score = effective_views / max(1, price)
            cpm_est_inr = int(round((price / max(1, p_med)) * 1000)) if p_med > 0 else None

            hist_n = int(c["pre_cutoff_posts"])
            if hist_n < 12:
                uncertainty_note = f"Based on only {hist_n} recent posts, so actual reach could shift more than usual."
            elif spread_ratio > 15:
                uncertainty_note = "Views jump up and down across past posts, so pair with steadier creators."
            elif spread_ratio > 6:
                uncertainty_note = "Past posts varied moderately around the typical number."
            else:
                uncertainty_note = f"Consistent reach across {hist_n} earlier posts (about 8 in 10 stayed in range)."

            status_labels = {
                "fast_growing": "rising fast",
                "growing": "growing",
                "stable": "steady",
                "declining": "slowing",
            }
            trend_label = status_labels.get(trend_info["status"], trend_info["status"].replace("_", " "))
            matched_rel = sorted(c["_sub_set"] & target_subtopics) if target_subtopics else []
            match_phrase = f"Strong match for {', '.join(matched_rel[:3])}. " if matched_rel else ""
            reason = (
                f"Expected around {p_med:,} views in the first 7 days on {topic_label} "
                f"({trend_label}, {trend_info['weekly_growth_pct']:+.1f}% a week). "
                f"{match_phrase}{uncertainty_note}"
            )

            candidates.append({
                "creator_id": cid,
                "creator_name": cname,
                "tier": c["tier"],
                "followers": int(c["followers_recorded_at_cutoff"]),
                "topic": c["primary_topic"],
                "matched_subtopics": c["top_subtopics"],
                "format": fmt_str,
                "simulated_price_inr": price,
                "pred_low": p_low,
                "pred_median": p_med,
                "pred_high": p_high,
                "cpm_est_inr": cpm_est_inr,
                "trend_status": trend_info["status"],
                "trend_growth_pct": trend_info["weekly_growth_pct"],
                "trust_score": audit_info["trust_score"],
                "reliability": rel_key,
                "audit_status": audit_info["status"],
                "audit_flags": clean_flags,
                "conflict_note": conflict_note,
                "topic_fit": round(fit, 2),
                "roi_score": round(roi_score, 4),
                "reason": reason,
                "uncertainty_note": uncertainty_note,
            })

        # Sort by forced includes first, then ROI score
        candidates.sort(key=lambda x: (x["creator_id"] in include_set, x["roi_score"]), reverse=True)

        min_fit_floor = 0.60
        selected = []
        skipped_conflicts = []
        skipped_other = []
        spent = 0
        eligible_prices = []

        for cand in candidates:
            is_forced = cand["creator_id"] in include_set
            if cand["audit_status"] == "flagged" and not is_forced:
                if cand["conflict_note"] or cand["topic_fit"] >= 1.15:
                    skipped_conflicts.append({
                        **cand,
                        "skip_reason": cand["conflict_note"] or " ".join(cand["audit_flags"]),
                    })
                continue

            if cand["topic_fit"] < min_fit_floor and not is_forced:
                if cand["topic_fit"] >= 0.35 and len(skipped_other) < 6:
                    skipped_other.append({
                        **cand,
                        "skip_reason": "Usually posts about different topics than your product.",
                    })
                continue

            eligible_prices.append(cand["simulated_price_inr"])

            if spent + cand["simulated_price_inr"] <= budget and len(selected) < 25:
                selected.append(cand)
                spent += cand["simulated_price_inr"]
            elif len(skipped_other) < 6:
                skipped_other.append({
                    **cand,
                    "skip_reason": "Left out because they did not fit your remaining budget or gave fewer views per rupee than other picks.",
                })

        # Prioritize showing real agent disagreements first in trade-offs
        trade_offs = (skipped_conflicts[:4] + skipped_other)[:6]

        min_eligible_price = min(eligible_prices) if eligible_prices else None
        empty_state_message = None
        if len(selected) == 0:
            if min_eligible_price is not None:
                empty_state_message = (
                    f"No checked creators fit inside ₹{budget:,}. "
                    f"The lowest estimated price for a matching creator is ₹{min_eligible_price:,}. "
                    f"Try raising your budget to at least ₹{max(15_000, min_eligible_price):,}, or allow more creator sizes."
                )
            else:
                empty_state_message = (
                    f"No checked creators matched your request inside ₹{budget:,}. "
                    "Try widening the topic, adding back creators you removed, or raising your budget."
                )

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
                "min_eligible_price_inr": min_eligible_price,
                "empty_state_message": empty_state_message,
                "data_source": "Based on real short-form video creator data (1,607 anonymous profiles).",
                "simulated_label": "Prices are rough estimates based on follower size — confirm actual quotes before booking. Creators are anonymized as Creator_XXXX IDs.",
            },
            "recommendations": selected,
            "trade_offs_and_skipped": trade_offs,
            "what_could_prove_it_wrong": [
                "A few videos can unexpectedly take off (1M+ views). Estimates focus on normal, repeatable posts rather than rare viral hits.",
                "Trending product topics can cool down faster than past weeks suggest.",
                "Creator prices are estimates from follower counts. Real quotes and negotiation can change which mix gives the best value.",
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
            "creator_name": get_fake_creator_name(cid),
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

    def _gemini_parse_pushback(
        self,
        message: str,
        current_goal: str,
        current_budget: int,
    ) -> tuple[dict | None, str]:
        if not get_gemini_api_key():
            return None, ""

        prompt = (
            "Parse a brand manager's follow-up instruction or question for an influencer campaign co-pilot.\n"
            f"Current goal: {current_goal}\n"
            f"Current budget (INR): {current_budget}\n"
            f"User message: {message}\n\n"
            f"Allowed subtopics/modifiers: {json.dumps(SUBTOPICS)}\n"
            f"Allowed formats: {json.dumps(FORMATS)}\n"
            'Allowed tier keywords: ["only micro", "only nano", "only macro", "micro", "macro", "all tiers"]\n\n'
            "Return ONLY a JSON object with keys:\n"
            '- "budget_inr": integer INR ONLY if user asks to change budget, else null\n'
            '- "exclude_creators": array of Creator_XXXX strings to remove/drop, else []\n'
            '- "include_creators": array of Creator_XXXX strings to add/keep, else []\n'
            '- "explain_creators": array of Creator_XXXX strings user asks about, else []\n'
            '- "goal_modifiers": array of short keyword phrases (from Allowed subtopics, formats, or tier keywords) to apply, else []\n'
            '- "is_question_only": boolean (true ONLY if user is just asking a question without requesting a plan/budget/creator change)'
        )
        parsed, err, model = call_gemini_json(
            prompt,
            temperature=0.0,
            timeout=5.0,
            retries=0,
        )
        if err or not isinstance(parsed, dict):
            return None, ""

        def _norm_cids(vals) -> list[str]:
            out = []
            for v in vals or []:
                m = re.search(r"(\d{1,4})", str(v))
                if m:
                    out.append(f"Creator_{int(m.group(1)):04d}")
            return list(dict.fromkeys(out))

        budget_val = parsed.get("budget_inr")
        clean_budget = int(budget_val) if isinstance(budget_val, (int, float)) and budget_val >= 1_000 else None
        mods = [str(x).strip() for x in (parsed.get("goal_modifiers") or []) if str(x).strip()]

        return {
            "budget_inr": clean_budget,
            "exclude_creators": _norm_cids(parsed.get("exclude_creators")),
            "include_creators": _norm_cids(parsed.get("include_creators")),
            "explain_creators": _norm_cids(parsed.get("explain_creators")),
            "goal_modifiers": mods,
            "is_question_only": bool(parsed.get("is_question_only", False)),
        }, model

    def _gemini_copilot_reply(
        self,
        *,
        message: str,
        action_summary: str,
        updated_plan: dict,
        looked_up: list[dict],
    ) -> tuple[str | None, str]:
        if not get_gemini_api_key():
            return None, ""

        context = {
            "action_taken": action_summary,
            "summary": updated_plan.get("summary", {}),
            "top_recommendations": [
                {
                    "creator_id": r["creator_id"],
                    "tier": r["tier"],
                    "followers": r["followers"],
                    "topic": r["topic"],
                    "simulated_price_inr": r["simulated_price_inr"],
                    "pred_low": r["pred_low"],
                    "pred_median": r["pred_median"],
                    "pred_high": r["pred_high"],
                    "trust_score": r["trust_score"],
                    "audit_flags": r["audit_flags"],
                }
                for r in (updated_plan.get("recommendations") or [])[:8]
            ],
            "skipped_trade_offs": [
                {
                    "creator_id": s["creator_id"],
                    "simulated_price_inr": s["simulated_price_inr"],
                    "trust_score": s["trust_score"],
                    "skip_reason": s.get("skip_reason"),
                }
                for s in (updated_plan.get("trade_offs_and_skipped") or [])[:4]
            ],
            "looked_up_creators": looked_up,
            "risks": updated_plan.get("what_could_prove_it_wrong") or [],
        }

        prompt = (
            "You are a calm, practical marketing advisor helping a business owner who sells products online. "
            "Reply in 2 to 4 short plain-text sentences (no markdown, no exclamation marks, no emojis, no long dashes). "
            'Use everyday business words and address the user as "you". Focus on what the numbers mean for their budget and reach. '
            "Never mention ML jargon (p10, p50, p90, quantile, CQR, Log-MAE, trust score decimals, or agents). "
            "Always refer to creators strictly by their anonymized ID (e.g. Creator_0638), never by real or synthetic human names. "
            "Say 'reliable', 'check first', or 'flagged' instead of decimal trust scores. "
            "Say 'typical views' and 'estimated price' (mention real quotes need confirming once only if helpful). "
            "Never promise guaranteed sales or orders. Only mention creator IDs, rupee amounts, and view counts that appear exactly in the data below.\n\n"
            f"Business owner message: {message}\n\n"
            f"Verified Plan Data:\n{json.dumps(context)}"
        )
        text, err, model = call_gemini_generate(
            prompt,
            temperature=0.2,
            timeout=6.0,
            retries=0,
        )
        if err or not text:
            return None, ""
        return text, model

    def handle_pushback(
        self,
        current_goal: str,
        current_budget: int,
        message: str,
        exclude_creators: list[str] | None = None,
        include_creators: list[str] | None = None,
        use_gemini: bool = True,
    ) -> dict:
        excl = list(exclude_creators or [])
        incl = list(include_creators or [])

        explain_cids: list[str] = []
        removed_cids: list[str] = []
        included_cids: list[str] = []
        goal_modifiers: list[str] = []
        new_budget = current_budget
        budget_changed = False

        def _apply_creator_action(cid: str, action: str) -> None:
            if action == "explain":
                if cid not in explain_cids:
                    explain_cids.append(cid)
            elif action == "remove":
                if cid not in excl:
                    excl.append(cid)
                if cid in incl:
                    incl.remove(cid)
                if cid in included_cids:
                    included_cids.remove(cid)
                if cid not in removed_cids:
                    removed_cids.append(cid)
            elif action == "include":
                if cid not in incl:
                    incl.append(cid)
                if cid in excl:
                    excl.remove(cid)
                if cid in removed_cids:
                    removed_cids.remove(cid)
                if cid not in included_cids:
                    included_cids.append(cid)

        # 1. Normalize creator display names to canonical IDs and split into ordered clauses
        normalized_message = self._normalize_creator_mentions(message)
        swap_pattern = re.compile(
            r"(?:swap(?:\s+out)?|replace)\s+creator[_\s-]?(\d{1,4})\s+(?:for|with)\s+creator[_\s-]?(\d{1,4})",
            re.IGNORECASE,
        )
        action_token_pattern = re.compile(
            r"\b(?:why\s+not|explain|why\s+skip|why\s+wasn't|why\s+was|"
            r"remove|drop|exclude|swap(?:\s+out)?|skip|without|reject|don't\s+use|dont\s+use|not(?=\s+creator)|no(?=\s+creator)|"
            r"include|add|keep|bring\s+back|force|use)\b",
            re.IGNORECASE,
        )
        clauses = [
            c.strip()
            for c in re.split(r"[?!;\n|]+|(?<!\d)[.,](?!\d)|\b(?:and|then|also|plus)\b", normalized_message, flags=re.IGNORECASE)
            if c.strip()
        ]

        goal_kw_pattern = re.compile(
            r"\b(?:tutorials?|how to|reviews?|unbox(?:ing)?|grwm|college|skincare|sunscreen|makeup|"
            r"micro|nano|macro|small(?:er)?|big|safer|steadier|steady|consistent|reliable|lower\s+risk|low\s+risk|"
            r"all\s+tiers?|any\s+tier|all\s+formats?|any\s+format|"
            r"fitness|cooking|tech|gam(?:ing|ers?)|smartphones?|budget|affordable|cheap|dupes?)\b",
            re.IGNORECASE,
        )
        remove_kws = ["remove", "drop", "exclude", "swap out", "swap", "skip", "without", "reject", "don't use", "dont use"]
        include_kws = ["include", "add", "keep", "bring back", "force", "use "]
        explain_kws = ["why not", "explain", "why skip", "why wasn't", "why was"]

        def _classify_action_token(tok: str) -> str:
            t = re.sub(r"\s+", " ", tok.lower()).strip()
            if any(k.strip() == t for k in explain_kws):
                return "explain"
            if any(k.strip() == t for k in remove_kws) or t in ("not", "no"):
                return "remove"
            return "include"

        last_creator_action = None
        for clause in clauses:
            # Handle explicit "swap out X for Y" / "replace X with Y" pairs in order
            for m in swap_pattern.finditer(clause):
                out_cid = f"Creator_{int(m.group(1)):04d}"
                in_cid = f"Creator_{int(m.group(2)):04d}"
                _apply_creator_action(out_cid, "remove")
                _apply_creator_action(in_cid, "include")
                last_creator_action = "include"

            clause_wo_swaps = swap_pattern.sub(" ", clause)
            cl = clause_wo_swaps.lower()
            cid_matches = list(re.finditer(r"creator[_\s-]?(\d{1,4})", cl))

            if cid_matches:
                # Clause-level fallback when action keywords trail or aren't directly before a cid
                if any(k in cl for k in explain_kws):
                    clause_fallback_action = "explain"
                elif any(k in cl for k in remove_kws) or re.search(r"\bnot\s+creator|\bno\s+creator", cl):
                    clause_fallback_action = "remove"
                elif any(k in cl for k in include_kws) or re.search(r"\bback\s+creator", cl):
                    clause_fallback_action = "include"
                else:
                    clause_fallback_action = last_creator_action or "explain"

                tok_matches = list(action_token_pattern.finditer(cl))
                for cm in cid_matches:
                    cid = f"Creator_{int(cm.group(1)):04d}"
                    prior_toks = [tm for tm in tok_matches if tm.end() <= cm.start()]
                    if prior_toks:
                        action = _classify_action_token(prior_toks[-1].group(0))
                    else:
                        action = clause_fallback_action
                    last_creator_action = action
                    _apply_creator_action(cid, action)

            # Check non-creator text in the same clause for budget / goal preferences
            clause_no_cids = re.sub(r"creator[_\s-]?\d{1,4}", " ", clause, flags=re.IGNORECASE).strip()
            extracted_budget = self._extract_budget(clause_no_cids)
            if extracted_budget is not None:
                new_budget = extracted_budget
                budget_changed = True

            # Strip purely numeric budget directive & generic "this/our/the budget" nouns
            pref_text = re.sub(
                r"\b(?:cut|reduce|lower|increase|raise|set|change|update|make)?\s*(?:the\s+)?budget\s+(?:is|of|to|=|:|at)\s*[^.,;!?]+",
                " ",
                clause_no_cids,
                flags=re.IGNORECASE,
            )
            pref_text = re.sub(
                r"\b(?:for\s+|within\s+|at\s+)?(?:this|our|my|the|that|current|total|campaign)\s+budget\b",
                " ",
                pref_text,
                flags=re.IGNORECASE,
            ).strip()
            is_question_clause = bool(
                re.match(
                    r"^(?:why|how|what|which|explain|compare|tell\s+me|can\s+you|could\s+you|does|did|is|are)\b",
                    clause.strip(),
                    re.IGNORECASE,
                )
            ) and not re.search(
                r"\b(?:focus\s+on|switch\s+to|only|prefer|use|add|remove|drop|cut|set)\b",
                clause,
                re.IGNORECASE,
            )
            if pref_text and not is_question_clause and goal_kw_pattern.search(pref_text):
                # Avoid appending bare creator action words
                cleaned_pref = re.sub(
                    r"\b(?:remove|drop|exclude|swap(?:\s+out)?|skip|include|add|keep|why\s+not|explain)\b",
                    " ",
                    pref_text,
                    flags=re.IGNORECASE,
                ).strip(" ,.-")
                if cleaned_pref:
                    goal_modifiers.append(cleaned_pref)

        # 3. Optional Gemini semantic parsing ONLY for open-ended/unparsed follow-ups
        ai_mode = "deterministic"
        ai_model = None
        question_only = False
        det_has_action = bool(explain_cids or removed_cids or included_cids or budget_changed or goal_modifiers)
        needs_semantic_parse = not det_has_action

        if use_gemini and needs_semantic_parse and get_gemini_api_key():
            gem_pb, gem_model = self._gemini_parse_pushback(normalized_message, current_goal, current_budget)
            if gem_pb:
                ai_mode = "gemini"
                ai_model = gem_model or None
                question_only = gem_pb["is_question_only"] and not det_has_action
                if not budget_changed and gem_pb["budget_inr"] is not None:
                    new_budget = gem_pb["budget_inr"]
                    budget_changed = True
                for cid in gem_pb["exclude_creators"]:
                    _apply_creator_action(cid, "remove")
                for cid in gem_pb["include_creators"]:
                    _apply_creator_action(cid, "include")
                for cid in gem_pb["explain_creators"]:
                    if cid not in explain_cids:
                        explain_cids.append(cid)
                for mod in gem_pb["goal_modifiers"]:
                    if mod.lower() not in " ".join(goal_modifiers).lower():
                        goal_modifiers.append(mod)

        new_goal = current_goal
        if goal_modifiers:
            new_goal = f"{current_goal}. {'; '.join(goal_modifiers)}"

        updated_plan = self.generate_plan(new_goal, new_budget, excl, incl, use_gemini=False)

        # Build combined, accurate response message
        reply_parts: list[str] = []
        looked_up_details: list[dict] = []
        for cid in explain_cids:
            info = self._lookup_creator_details(cid, new_goal, new_budget)
            if not info:
                reply_parts.append(f"We could not find that creator in our current list.")
            else:
                clean_audit_flags = [_humanize_flag(f) for f in (info["audit"].get("flags") or []) if f]
                info_for_llm = {**info, "audit": {**info["audit"], "flags": clean_audit_flags}}
                looked_up_details.append(info_for_llm)
                rel = _reliability_label(float(info["audit"]["trust_score"]), info["audit"]["status"])
                rel_phrase = {
                    "reliable": "Looks reliable based on past posts.",
                    "check_first": "Mostly fine, with a small watch-out to glance at first.",
                    "needs_review": "Flagged for review before you pay.",
                }[rel]
                flags = " ".join(clean_audit_flags) if clean_audit_flags else "No concerns found."
                in_plan = any(r["creator_id"] == cid for r in updated_plan["recommendations"])
                status_txt = "is in your plan" if in_plan else "was left out because other creators gave more views per rupee or matched your product better"
                reply_parts.append(
                    f"{info['creator_id']} ({_humanize_tier(info['tier'])}, {info['followers']:,} followers) "
                    f"{status_txt}. Expect around {info['pred_median']:,} views in the first 7 days "
                    f"(likely {info['pred_low']:,} to {info['pred_high']:,}) at an est. ₹{info['simulated_price_inr']:,}. "
                    f"{rel_phrase} {flags}"
                )

        plan_modified = bool(removed_cids or included_cids or budget_changed or goal_modifiers)
        summary = updated_plan["summary"]
        actions_desc = []
        if removed_cids:
            actions_desc.append(f"Removed {', '.join(removed_cids)}")
        if included_cids:
            actions_desc.append(f"Added {', '.join(included_cids)}")
        if budget_changed:
            actions_desc.append(f"set budget to ₹{new_budget:,}")
        if goal_modifiers:
            clean_mods = ", ".join(m.strip() for m in goal_modifiers if m.strip())
            actions_desc.append(f"adjusted for {clean_mods.lower()}")

        if plan_modified or not reply_parts:
            raw_prefix = " and ".join(actions_desc) if actions_desc else f"Updated your plan for ₹{new_budget:,}"
            prefix = raw_prefix[0].upper() + raw_prefix[1:]
            if summary["creators_backed"] == 0:
                reply_parts.append(f"{prefix}. {summary['empty_state_message']}")
            else:
                cpm = int(round((summary["allocated_inr"] / max(1, summary["expected_views_median"])) * 1000)) if summary["expected_views_median"] > 0 else None
                cpm_txt = f" (~₹{cpm:,} per 1,000 views est.)" if cpm else ""
                reply_parts.append(
                    f"{prefix}. Your updated plan picks {summary['creators_backed']} creators within ₹{summary['budget_inr']:,}, "
                    f"aiming for about {summary['expected_views_median']:,} typical views in the first 7 days{cpm_txt}."
                )

        final_reply = " ".join(reply_parts)
        if use_gemini and needs_semantic_parse and get_gemini_api_key():
            gem_reply, gem_reply_model = self._gemini_copilot_reply(
                message=message,
                action_summary=" & ".join(actions_desc) if actions_desc else ("Answered your question without changing the plan" if question_only else "Reviewed your creator list"),
                updated_plan=updated_plan,
                looked_up=looked_up_details,
            )
            if gem_reply:
                final_reply = gem_reply
                ai_mode = "gemini"
                ai_model = gem_reply_model or ai_model

        action_type = "plan_updated" if (plan_modified or (not explain_cids and not question_only)) else "explanation"

        return {
            "action": action_type,
            "reply": final_reply,
            "plan": updated_plan,
            "updated_goal": new_goal,
            "exclude_creators": excl,
            "include_creators": incl,
            "ai_mode": ai_mode,
            "ai_model": ai_model,
        }
