"""
Data pipeline for Spend It Right.
Generates a reproducible, anonymized public-schema creator post dataset
with temporal split (train before CUTOFF_DATE, test on/after CUTOFF_DATE)
and clearly labeled simulated creator pricing.
"""
from __future__ import annotations

import numpy as np
import pandas as pd
from datetime import datetime, timedelta

CUTOFF_DATE = "2026-10-01"

TOPICS = [
    "skincare_routine",
    "sunscreen_review",
    "college_grwm",
    "budget_beauty",
    "dermatology_myths",
    "fitness_recovery",
    "tech_desk_setup",
    "hostel_hacks",
]

FORMATS = ["tutorial", "review", "vlog", "short_tip"]

# Topic momentum trajectories (some rising, some peaking/declining)
TOPIC_TRENDS = {
    "skincare_routine": {"base": 1.0, "slope": 0.035},
    "sunscreen_review": {"base": 0.9, "slope": 0.055},   # fast-growing
    "college_grwm": {"base": 1.05, "slope": 0.042},      # growing
    "budget_beauty": {"base": 1.0, "slope": 0.025},
    "dermatology_myths": {"base": 0.85, "slope": 0.048}, # fast-growing
    "fitness_recovery": {"base": 1.1, "slope": -0.010},  # cooling
    "tech_desk_setup": {"base": 1.15, "slope": -0.018},  # declining
    "hostel_hacks": {"base": 0.95, "slope": 0.030},
}


def generate_dataset(seed: int = 42) -> tuple[pd.DataFrame, pd.DataFrame]:
    """
    Returns (creators_df, posts_df) with anonymized creator IDs.
    posts_df spans 24 weeks; CUTOFF_DATE splits train (older) vs test (newer).
    """
    rng = np.random.default_rng(seed)
    n_creators = 30
    start_date = datetime(2026, 5, 1)
    n_weeks = 26

    creators = []
    for i in range(1, n_creators + 1):
        cid = f"Creator_{i:03d}"
        tier = rng.choice(["nano", "micro", "mid", "macro"], p=[0.25, 0.35, 0.25, 0.15])
        if tier == "nano":
            followers = int(rng.integers(8_000, 25_000))
            base_views = float(rng.integers(4_000, 14_000))
            sim_price = int(rng.integers(18_000, 40_000))
        elif tier == "micro":
            followers = int(rng.integers(25_000, 95_000))
            base_views = float(rng.integers(12_000, 45_000))
            sim_price = int(rng.integers(45_000, 95_000))
        elif tier == "mid":
            followers = int(rng.integers(95_000, 350_000))
            base_views = float(rng.integers(35_000, 120_000))
            sim_price = int(rng.integers(110_000, 240_000))
        else:  # macro
            followers = int(rng.integers(350_000, 1_200_000))
            base_views = float(rng.integers(60_000, 220_000))
            sim_price = int(rng.integers(280_000, 520_000))

        # Assign primary & secondary topics
        primary_topic = rng.choice(TOPICS)
        secondary_topic = rng.choice([t for t in TOPICS if t != primary_topic])
        preferred_format = rng.choice(FORMATS)

        # Some creators have suspicious/inflated engagement or poor brand fit
        is_suspicious = bool(i in {4, 11, 19, 26})
        # Some macro creators have stale audiences (high followers, lower real attention)
        is_stale_macro = bool(tier == "macro" and i % 2 == 0)
        if is_stale_macro:
            base_views *= 0.55

        creators.append({
            "creator_id": cid,
            "tier": tier,
            "followers_recorded_at_cutoff": followers,
            "primary_topic": primary_topic,
            "secondary_topic": secondary_topic,
            "preferred_format": preferred_format,
            "simulated_price_inr": sim_price,
            "is_suspicious_ground_truth": is_suspicious,
            "base_views": base_views,
        })

    creators_df = pd.DataFrame(creators)

    posts = []
    post_id = 1
    for _, c in creators_df.iterrows():
        n_posts = int(rng.integers(14, 24))
        post_days = sorted(rng.integers(0, n_weeks * 7, size=n_posts))
        prev_day = -7
        for d in post_days:
            dt = start_date + timedelta(days=int(d))
            week_idx = int(d // 7)
            topic = c["primary_topic"] if rng.random() < 0.72 else c["secondary_topic"]
            fmt = c["preferred_format"] if rng.random() < 0.65 else rng.choice(FORMATS)

            trend_cfg = TOPIC_TRENDS[topic]
            topic_mult = trend_cfg["base"] + trend_cfg["slope"] * week_idx
            fmt_mult = 1.25 if fmt == "tutorial" else (1.10 if fmt == "review" else 0.92)
            days_gap = int(d - prev_day)
            prev_day = int(d)
            consistency_mult = 1.08 if 3 <= days_gap <= 10 else 0.93

            noise = float(rng.lognormal(mean=0.0, sigma=0.22))
            views = int(max(500, c["base_views"] * topic_mult * fmt_mult * consistency_mult * noise))

            # Engagement rate
            if c["is_suspicious_ground_truth"]:
                # Suspiciously high like/comment ratio or erratic spikes
                eng_rate = float(rng.uniform(0.14, 0.26))
                if rng.random() < 0.35:
                    views = int(views * 2.4)
            else:
                eng_rate = float(rng.uniform(0.025, 0.085))

            likes = int(views * eng_rate * rng.uniform(0.82, 0.92))
            comments = int(views * eng_rate * rng.uniform(0.08, 0.18))

            posts.append({
                "post_id": f"P_{post_id:04d}",
                "creator_id": c["creator_id"],
                "post_date": dt.strftime("%Y-%m-%d"),
                "week_idx": week_idx,
                "topic": topic,
                "format": fmt,
                "days_since_last_post": days_gap,
                "views": views,
                "likes": likes,
                "comments": comments,
                "engagement_rate": round((likes + comments) / max(1, views), 4),
            })
            post_id += 1

    posts_df = pd.DataFrame(posts).sort_values(["post_date", "creator_id"]).reset_index(drop=True)
    return creators_df, posts_df
