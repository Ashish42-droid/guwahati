"""
FastAPI ML Microservice for Spend It Right.
Serves the trained Influencer Intel (CQR Quantile), Trend Scout, and Campaign Auditor models
backed by 199,000 real TikTok posts (lingbow/tiktok-video-engagement-200k).
"""
from __future__ import annotations

import json
from pathlib import Path
import time
import joblib
from fastapi import FastAPI, HTTPException, Query, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel

from backend.env import get_configured_gemini_model, get_gemini_api_key, load_project_env

load_project_env()

from backend.agents import SpendItRightEngine
from backend.prepare_real_data import DATA_DIR
from backend.validation import (
    LLM_BASELINE_CACHE,
    README_LLM_BASELINE_BENCHMARK,
    merge_llm_baseline_into_validation,
    refresh_llm_baseline,
    run_validation_suite,
)

ENGINE_CACHE = DATA_DIR / "engine_bundle.joblib"
RUNTIME_CACHE = DATA_DIR / "runtime_engine.joblib"
VAL_CACHE = DATA_DIR / "validation_cache.json"
FRONTEND_DIR = Path(__file__).resolve().parent.parent / "frontend"


def _sync_validation_llm_cache(val_obj: dict) -> dict:
    c2 = val_obj.get("check_2_baselines", {})
    if c2.get("zero_shot_llm_log_mae") is None and LLM_BASELINE_CACHE.exists():
        try:
            llm_obj = json.loads(LLM_BASELINE_CACHE.read_text(encoding="utf-8"))
            merge_llm_baseline_into_validation(val_obj, llm_obj)
            VAL_CACHE.write_text(json.dumps(val_obj, indent=2), encoding="utf-8")
        except Exception:
            pass
    elif c2.get("zero_shot_llm_log_mae") is None:
        merge_llm_baseline_into_validation(val_obj, README_LLM_BASELINE_BENCHMARK)
        val_obj.setdefault("check_2_baselines", {})["zero_shot_llm_source"] = "readme_benchmark"
    return val_obj


def _load_or_build() -> tuple[SpendItRightEngine, dict]:
    if RUNTIME_CACHE.exists() and VAL_CACHE.exists():
        engine_obj = joblib.load(RUNTIME_CACHE)
        engine_obj._ensure_fast_cache(warm_all_formats=True)
        val_obj = _sync_validation_llm_cache(json.loads(VAL_CACHE.read_text(encoding="utf-8")))
        return engine_obj, val_obj

    if ENGINE_CACHE.exists() and VAL_CACHE.exists():
        full_engine = joblib.load(ENGINE_CACHE)
        runtime_obj = full_engine.make_runtime_copy()
        joblib.dump(runtime_obj, RUNTIME_CACHE, compress=0)
        val_obj = _sync_validation_llm_cache(json.loads(VAL_CACHE.read_text(encoding="utf-8")))
        return runtime_obj, val_obj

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
    runtime_obj = engine_obj.make_runtime_copy()
    joblib.dump(runtime_obj, RUNTIME_CACHE, compress=0)
    VAL_CACHE.write_text(json.dumps(val_obj, indent=2), encoding="utf-8")
    return runtime_obj, val_obj


app = FastAPI(title="Spend It Right: Creator scoring service")
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.middleware("http")
async def add_timing_header(request: Request, call_next):
    t0 = time.perf_counter()
    response = await call_next(request)
    response.headers["X-Process-Time-Ms"] = f"{(time.perf_counter() - t0) * 1000:.1f}"
    return response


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
    gemini_key = get_gemini_api_key()
    posts_count = (
        len(engine.posts_df)
        if getattr(engine, "posts_df", None) is not None
        else int(validation_cache.get("train_posts", 0) + validation_cache.get("test_posts", 0))
    )
    return {
        "status": "ok",
        "service": "python-ml",
        "creators": int(len(engine.creators_df)),
        "posts": posts_count,
        "gemini_configured": bool(gemini_key),
        "gemini_model": get_configured_gemini_model() or None,
        "llm_baseline_cached": LLM_BASELINE_CACHE.exists(),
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
def get_validation(run_llm: bool = Query(default=False)):
    global validation_cache
    c2 = validation_cache.get("check_2_baselines", {})
    has_live_llm = (
        c2.get("zero_shot_llm_log_mae") is not None
        and c2.get("zero_shot_llm_source") != "readme_benchmark"
    )
    if run_llm and not has_live_llm and get_gemini_api_key():
        try:
            updated = refresh_llm_baseline(engine, validation_cache, force=False)
            updated.setdefault("check_2_baselines", {})["zero_shot_llm_source"] = "live_cache"
            validation_cache = updated
            VAL_CACHE.write_text(json.dumps(validation_cache, indent=2), encoding="utf-8")
        except Exception:
            pass
    return _sync_validation_llm_cache(validation_cache)


@app.post("/api/validation/llm-baseline")
def run_llm_baseline(force: bool = Query(default=True)):
    global validation_cache
    if not get_gemini_api_key():
        raise HTTPException(
            status_code=400,
            detail="GEMINI_API_KEY is missing from .env. Add your key there first to run this test.",
        )
    try:
        updated = refresh_llm_baseline(engine, validation_cache, force=force)
        updated.setdefault("check_2_baselines", {})["zero_shot_llm_source"] = "live_cache"
        validation_cache = updated
        VAL_CACHE.write_text(json.dumps(validation_cache, indent=2), encoding="utf-8")
        return validation_cache
    except Exception as exc:
        raise HTTPException(status_code=502, detail=str(exc))


if FRONTEND_DIR.exists():
    app.mount("/static", StaticFiles(directory=str(FRONTEND_DIR)), name="static")


@app.get("/")
def serve_index():
    return FileResponse(str(FRONTEND_DIR / "index.html"))
