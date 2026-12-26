"""
FastAPI server for Spend It Right.
Serves the multi-agent API and the AI-native web co-pilot UI.
"""
from __future__ import annotations

from pathlib import Path
from fastapi import FastAPI
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel

from backend.agents import SpendItRightEngine
from backend.validation import run_validation_suite

app = FastAPI(title="Spend It Right — AI-Native Campaign Co-Pilot")
engine = SpendItRightEngine()
validation_cache = run_validation_suite()

FRONTEND_DIR = Path(__file__).resolve().parent.parent / "frontend"


class PlanRequest(BaseModel):
    goal: str
    budget_inr: int | None = None


class PushbackRequest(BaseModel):
    current_goal: str
    current_budget: int
    message: str


@app.post("/api/plan")
def create_plan(req: PlanRequest):
    return engine.generate_plan(req.goal, req.budget_inr)


@app.post("/api/pushback")
def pushback(req: PushbackRequest):
    return engine.handle_pushback(req.current_goal, req.current_budget, req.message)


@app.get("/api/validation")
def get_validation():
    return validation_cache


if FRONTEND_DIR.exists():
    app.mount("/static", StaticFiles(directory=str(FRONTEND_DIR)), name="static")


@app.get("/")
def serve_index():
    return FileResponse(str(FRONTEND_DIR / "index.html"))
