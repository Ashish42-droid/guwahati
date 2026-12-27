"""
Downloads and processes the real Hugging Face dataset:
  lingbow/tiktok-video-engagement-200k
Joins:
  - videos.parquet (content metadata, topics, emotions, hashtags)
  - engagement_daily.parquet (filtered to days_since_post == 7 for same-age outcomes)
  - creator_daily.parquet (strictly pre-post / day-before follower counts)
Anonymizes all creator IDs (Creator_0001, ...) and strips raw PII/text.
"""
from __future__ import annotations

from pathlib import Path
import re
import numpy as np
import pandas as pd
from huggingface_hub import hf_hub_download

REPO_ID = "lingbow/tiktok-video-engagement-200k"
CUTOFF_DATE = "2024-10-01"

DATA_DIR = Path(__file__).resolve().parent.parent / "data"
POSTS_CACHE = DATA_DIR / "tiktok_posts_clean.parquet"
CREATORS_CACHE = DATA_DIR / "tiktok_creators_clean.parquet"

NICHE_KEYWORDS = {
    "sunscreen": ["sunscreen", "spf", "sunblock", "uv protection"],
    "skincare": ["skincare", "skin care", "cleanser", "moisturizer", "serum", "acne", "glowing skin"],
    "makeup": ["makeup", "lipstick", "mascara", "foundation", "concealer", "blush"],
    "beauty": ["beauty", "cosmetic", "haircare", "hair care", "fragrance", "perfume"],
    "college": ["college", "university", "campus", "dorm", "student", "hostel", "freshman"],
    "budget": ["budget", "affordable", "cheap", "dupe", "under $", "save money", "drugstore"],
    "tutorial": ["tutorial", "how to", "step by step", "guide", "routine"],
    "review": ["review", "honest", "unboxing", "worth it", "test", "testing", "rating"],
    "grwm": ["grwm", "get ready with me"],
    "fitness": ["fitness", "workout", "gym", "protein", "pilates", "running", "recovery"],
    "cooking": ["recipe", "cooking", "bake", "meal prep", "kitchen", "food"],
    "tech": ["tech", "desk setup", "laptop", "gadget", "iphone", "app"],
}


def _extract_tags(text_series: pd.Series) -> tuple[pd.Series, pd.Series]:
    lower = text_series.fillna("").str.lower()
    tag_lists = [[] for _ in range(len(lower))]

    for tag, kws in NICHE_KEYWORDS.items():
        pattern = "|".join(re.escape(k) for k in kws)
        mask = lower.str.contains(pattern, regex=True)
        for idx in np.flatnonzero(mask.values):
            tag_lists[idx].append(tag)

    subtopics = pd.Series(["|".join(t) if t else "general" for t in tag_lists], index=text_series.index)

    # Primary format tag
    fmt = pd.Series("general", index=text_series.index)
    for f in ["grwm", "tutorial", "review"]:
        mask = subtopics.str.contains(f, regex=False)
        fmt = fmt.where(~mask, f)
    return subtopics, fmt


def _assign_tier_and_sim_price(followers: float) -> tuple[str, int]:
    """
    Simulated creator rate card in INR purely from pre-cutoff follower count
    (ONLY simulated field; clearly labeled in UI & API).
    Follows realistic sub-linear follower pricing (~₹6k nano -> ~₹3.6L @ 1M -> ~₹9L+ mega),
    so follower counts reflect market price while real day-7 engagement is 100% real data.
    """
    if followers < 10_000:
        tier = "nano"
    elif followers < 50_000:
        tier = "micro"
    elif followers < 250_000:
        tier = "mid"
    else:
        tier = "macro"
    raw_price = 120.0 * (max(1_000.0, float(followers)) ** 0.58)
    price = int(round(raw_price / 500.0) * 500)
    return tier, max(5_000, price)


def build_clean_dataset(force: bool = False) -> tuple[pd.DataFrame, pd.DataFrame]:
    if not force and POSTS_CACHE.exists() and CREATORS_CACHE.exists():
        return pd.read_parquet(CREATORS_CACHE), pd.read_parquet(POSTS_CACHE)

    DATA_DIR.mkdir(parents=True, exist_ok=True)
    print("Downloading/reading lingbow/tiktok-video-engagement-200k tables from Hugging Face...")

    p_vid = hf_hub_download(REPO_ID, "videos.parquet", repo_type="dataset")
    p_eng = hf_hub_download(REPO_ID, "engagement_daily.parquet", repo_type="dataset")
    p_cre = hf_hub_download(REPO_ID, "creator_daily.parquet", repo_type="dataset")

    # 1. Day-7 engagement snapshot (same post age for fair comparison)
    eng = pd.read_parquet(
        p_eng,
        columns=["video_id", "days_since_post", "play_count", "like_count", "comment_count", "share_count", "collect_count"],
    )
    eng7 = eng[eng["days_since_post"] == 7].drop_duplicates("video_id").copy()
    eng7 = eng7.rename(columns={
        "play_count": "views",
        "like_count": "likes",
        "comment_count": "comments",
        "share_count": "shares",
        "collect_count": "collects",
    })

    # 2. Video content metadata
    vid_cols = [
        "video_id", "author_id", "create_date", "topic", "is_english", "duration",
        "is_ads", "created_by_ai", "word_count", "emoji_count", "question_count",
        "hashtag_count", "speaking_rate", "joy", "anger", "surprise", "sadness",
        "disgust", "fear", "desc", "gpt_summary", "hashtags",
    ]
    vid = pd.read_parquet(p_vid, columns=vid_cols)
    df = eng7.merge(vid, on="video_id", how="inner")

    # 3. Pre-post creator stats: shift creator_daily by 1 day so metrics are strictly prior to post_date
    cre = pd.read_parquet(
        p_cre,
        columns=["author_id", "date", "follower_count", "following_count", "total_favorited", "video_count", "enterprise_verified"],
    ).sort_values(["author_id", "date"]).copy()
    cre["prior_followers"] = cre.groupby("author_id")["follower_count"].shift(1).fillna(cre["follower_count"])
    cre["prior_total_favorited"] = cre.groupby("author_id")["total_favorited"].shift(1).fillna(cre["total_favorited"])
    cre["prior_video_count"] = cre.groupby("author_id")["video_count"].shift(1).fillna(cre["video_count"])
    cre["used_same_day_fallback"] = cre.groupby("author_id")["follower_count"].shift(1).isna().astype(int)

    df = df.merge(
        cre[["author_id", "date", "prior_followers", "prior_total_favorited", "prior_video_count", "enterprise_verified", "used_same_day_fallback"]],
        left_on=["author_id", "create_date"],
        right_on=["author_id", "date"],
        how="left",
    )

    # Keep creators with solid longitudinal history before & after CUTOFF_DATE
    pre_counts = df[df["create_date"] < CUTOFF_DATE].groupby("author_id").size()
    post_counts = df[df["create_date"] >= CUTOFF_DATE].groupby("author_id").size()
    active_authors = sorted(
        a for a in pre_counts.index.intersection(post_counts.index)
        if pre_counts[a] >= 8 and post_counts[a] >= 3
    )
    df = df[df["author_id"].isin(active_authors)].copy()

    # Deterministic anonymization (Creator_0001 .. Creator_NNNN) - drop raw author_id & video_id
    author_map = {a: f"Creator_{i:04d}" for i, a in enumerate(active_authors, start=1)}
    df["creator_id"] = df["author_id"].map(author_map)

    # Extract safe niche/format tags without persisting raw descriptions
    hashtag_str = df["hashtags"].apply(
        lambda hs: " ".join((h.get("hashtag_name") or "") for h in hs if isinstance(h, dict))
        if isinstance(hs, (list, np.ndarray)) else ""
    )
    combined_text = df["desc"].fillna("") + " " + df["gpt_summary"].fillna("") + " " + hashtag_str
    df["subtopics"], df["format_tag"] = _extract_tags(combined_text)

    df["post_date"] = df["create_date"].astype(str)
    min_dt = pd.to_datetime(df["post_date"]).min()
    df["week_idx"] = ((pd.to_datetime(df["post_date"]) - min_dt).dt.days // 7).astype(int)

    df["views"] = pd.to_numeric(df["views"], errors="coerce").fillna(0).astype(int)
    df["likes"] = pd.to_numeric(df["likes"], errors="coerce").fillna(0).astype(int)
    df["comments"] = pd.to_numeric(df["comments"], errors="coerce").fillna(0).astype(int)
    df["shares"] = pd.to_numeric(df["shares"], errors="coerce").fillna(0).astype(int)
    df["collects"] = pd.to_numeric(df["collects"], errors="coerce").fillna(0).astype(int)
    df["is_ads"] = pd.to_numeric(df["is_ads"], errors="coerce").fillna(0).astype(int)
    df["created_by_ai"] = pd.to_numeric(df["created_by_ai"], errors="coerce").fillna(0).astype(int)
    df["enterprise_verified"] = pd.to_numeric(df["enterprise_verified"], errors="coerce").fillna(0).astype(int)
    df["engagement_rate"] = ((df["likes"] + df["comments"] + df["shares"]) / np.maximum(1, df["views"])).round(5)

    for col in ["duration", "word_count", "emoji_count", "question_count", "hashtag_count", "speaking_rate",
                "joy", "anger", "surprise", "sadness", "disgust", "fear",
                "prior_followers", "prior_total_favorited", "prior_video_count"]:
        df[col] = pd.to_numeric(df[col], errors="coerce").fillna(0.0).astype(float)

    keep_cols = [
        "creator_id", "post_date", "week_idx", "topic", "subtopics", "format_tag",
        "is_english", "duration", "is_ads", "created_by_ai",
        "word_count", "emoji_count", "question_count", "hashtag_count", "speaking_rate",
        "joy", "anger", "surprise", "sadness", "disgust", "fear",
        "prior_followers", "prior_total_favorited", "prior_video_count", "enterprise_verified",
        "used_same_day_fallback",
        "views", "likes", "comments", "shares", "collects", "engagement_rate",
    ]
    posts_clean = df[keep_cols].sort_values(["post_date", "creator_id"]).reset_index(drop=True)

    # Compute creator metadata strictly from PRE-CUTOFF history
    pre_df = posts_clean[posts_clean["post_date"] < CUTOFF_DATE]
    creators_rows = []
    for cid, grp in pre_df.groupby("creator_id"):
        grp_sorted = grp.sort_values("post_date")
        followers_cutoff = float(grp_sorted["prior_followers"].iloc[-1])
        med_views = float(grp_sorted["views"].median())
        tier, sim_price = _assign_tier_and_sim_price(followers_cutoff)

        # Top topics & subtopics pre-cutoff
        primary_topic = grp["topic"].mode().iloc[0]
        all_tags = []
        for s in grp["subtopics"]:
            if s != "general":
                all_tags.extend(s.split("|"))
        tag_counts = pd.Series(all_tags).value_counts().head(5).index.tolist() if all_tags else []

        creators_rows.append({
            "creator_id": cid,
            "tier": tier,
            "followers_recorded_at_cutoff": int(followers_cutoff),
            "primary_topic": primary_topic,
            "top_subtopics": "|".join(tag_counts) if tag_counts else "general",
            "preferred_format": grp["format_tag"].mode().iloc[0],
            "pre_cutoff_posts": int(len(grp)),
            "pre_cutoff_median_views": int(med_views),
            "english_ratio": round(float(grp["is_english"].mean()), 2),
            "simulated_price_inr": sim_price,
        })

    creators_clean = pd.DataFrame(creators_rows).sort_values("creator_id").reset_index(drop=True)

    creators_clean.to_parquet(CREATORS_CACHE, index=False)
    posts_clean.to_parquet(POSTS_CACHE, index=False)
    print(f"Saved {len(creators_clean)} anonymized creators and {len(posts_clean)} real posts to {DATA_DIR}")
    return creators_clean, posts_clean


if __name__ == "__main__":
    build_clean_dataset(force=True)
