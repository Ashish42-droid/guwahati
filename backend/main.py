"""
FastAPI ML Microservice for Spend It Right.
Serves the trained Influencer Intel (CQR Quantile), Trend Scout, and Campaign Auditor models
backed by 199,000 real TikTok posts (lingbow/tiktok-video-engagement-200k).
"""
from __future__ import annotations

import json
from pathlib import Path
import joblib
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel

from backend.agents import SpendItRightEngine
from backend.prepare_real_data import DATA_DIR
from backend.validation import run_validation_suite

ENGINE_CACHE = DATA_DIR / "engine_bundle.joblib"
VAL_CACHE = DATA_DIR / "validation_cache.json"
FRONTEND_DIR = Path(__file__).resolve().parent.parent / "frontend"


def _load_or_build() -> tuple[SpendItRightEngine, dict]:
    if ENGINE_CACHE.exists() and VAL_CACHE.exists():
        engine_obj = joblib.load(ENGINE_CACHE)
        val_obj = json.loads(VAL_CACHE.read_text(encoding="utf-8"))
        return engine_obj, val_obj

    DATA_DIR.mkdir(parents=True, exist_ok=True)
    engine_obj = SpendItRightEngine()
    val_obj = run_validation_suite(
        creators_df=engine_obj.creators_df,
        posts_df=engine_obj.posts_df,
        feat_df=engine_obj.feat_df,
        intel=engine_obj.intel,
        trend=engine_obj.trend,
        auditor=engine_obj.auditor,
    )
    joblib.dump(engine_obj, ENGINE_CACHE, compress=3)
    VAL_CACHE.write_text(json.dumps(val_obj, indent=2), encoding="utf-8")
    return engine_obj, val_obj


app = FastAPI(title="Spend It Right — Python ML Microservice")
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)
engine, validation_cache = _load_or_build()


class PlanRequest(BaseModel):
    goal: str
    budget_inr: int | None = None


class PushbackRequest(BaseModel):
    current_goal: str
    current_budget: int
    message: str
    exclude_creators: list[str] = []
    include_creators: list[str] = []


@app.get("/api/health")
def health():
    return {
        "status": "ok",
        "service": "python-ml",
        "creators": int(len(engine.creators_df)),
        "posts": int(len(engine.posts_df)),
    }


@app.post("/api/plan")
def create_plan(req: PlanRequest):
    return engine.generate_plan(req.goal, req.budget_inr)


@app.post("/api/pushback")
def pushback(req: PushbackRequest):
    return engine.handle_pushback(
        req.current_goal,
        req.current_budget,
        req.message,
        req.exclude_creators,
        req.include_creators,
    )


@app.get("/api/validation")
def get_validation():
    return validation_cache


if FRONTEND_DIR.exists():
    app.mount("/static", StaticFiles(directory=str(FRONTEND_DIR)), name="static")


@app.get("/")
def serve_index():
    return FileResponse(str(FRONTEND_DIR / "index.html"))
