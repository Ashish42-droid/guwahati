"""
Data pipeline for Spend It Right backed by the real Hugging Face dataset:
  lingbow/tiktok-video-engagement-200k
Loads anonymized creator & day-7 post engagement data.
"""
from __future__ import annotations

import pandas as pd

from backend.prepare_real_data import (
    CUTOFF_DATE,
    NICHE_KEYWORDS,
    build_clean_dataset,
)

TOPICS = [
    "Beauty_Fashion",
    "Shopping_Products",
    "Life_hacks_Personal_growth",
    "Lifestyle",
    "Sports_Fitness",
    "Cooking_Food",
    "Dance_Music",
    "Movies_TV_Books",
    "Others",
]

SUBTOPICS = list(NICHE_KEYWORDS.keys())
FORMATS = ["tutorial", "review", "grwm", "general"]


def load_dataset() -> tuple[pd.DataFrame, pd.DataFrame]:
    """
    Returns (creators_df, posts_df) with anonymized creator IDs (Creator_0001..).
    posts_df spans 2024-06-24 to 2024-11-09; CUTOFF_DATE (2024-10-01) splits train vs test.
    """
    return build_clean_dataset(force=False)
