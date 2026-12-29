"""
Centralized .env loading and lightweight Gemini REST helpers for Spend It Right.
Always discovers the repository root .env regardless of the working directory
and treats empty/placeholder keys safely so deterministic ML remains available.
"""
from __future__ import annotations

import json
import os
from pathlib import Path
import re
import time
from typing import Any
import requests

try:
    from dotenv import dotenv_values, load_dotenv
except ImportError:  # pragma: no cover - safe fallback if python-dotenv is absent
    dotenv_values = None
    load_dotenv = None

ROOT_DIR = Path(__file__).resolve().parent.parent
ENV_FILE = ROOT_DIR / ".env"

_PLACEHOLDER_VALUES = {
    "",
    "your_api_key_here",
    "your_gemini_api_key",
    "your-gemini-api-key",
    "paste_your_key_here",
    "changeme",
}

_PREFERRED_FLASH_MODELS = (
    "gemini-flash-lite-latest",
    "gemini-3.5-flash-lite",
    "gemini-3.5-flash",
    "gemini-3-flash-preview",
)

_MODEL_CACHE: dict[str, str] = {}
_HTTP_SESSION = requests.Session()


def _clean_value(raw: str | None) -> str:
    val = (raw or "").strip().strip('"').strip("'")
    if val.lower() in _PLACEHOLDER_VALUES:
        return ""
    return val


def _read_env_file_map() -> dict[str, str]:
    if not ENV_FILE.exists():
        return {}
    if dotenv_values is not None:
        parsed = dotenv_values(ENV_FILE)
        return {str(k): _clean_value(v) for k, v in parsed.items() if k}

    out: dict[str, str] = {}
    for line in ENV_FILE.read_text(encoding="utf-8").splitlines():
        stripped = line.strip()
        if not stripped or stripped.startswith("#") or "=" not in stripped:
            continue
        key, val = stripped.split("=", 1)
        out[key.strip()] = _clean_value(val)
    return out


def load_project_env() -> bool:
    """Loads root .env into os.environ for non-empty values (prioritizing explicit .env entries)."""
    if not ENV_FILE.exists():
        return False
    if load_dotenv is not None:
        load_dotenv(dotenv_path=ENV_FILE, override=False)
    for key, val in _read_env_file_map().items():
        if val:
            os.environ[key] = val
    return True


def get_env_value(key: str, default: str = "") -> str:
    """Reads a variable, prioritizing a non-empty value in root .env, then os.environ."""
    file_val = _clean_value(_read_env_file_map().get(key))
    if file_val:
        return file_val
    env_val = _clean_value(os.environ.get(key))
    return env_val or default


def get_gemini_api_key() -> str:
    """Returns configured GEMINI_API_KEY or GOOGLE_API_KEY, or empty string if unset."""
    file_map = _read_env_file_map()
    for k in ("GEMINI_API_KEY", "GOOGLE_API_KEY"):
        val = _clean_value(file_map.get(k))
        if val:
            return val
    for k in ("GEMINI_API_KEY", "GOOGLE_API_KEY"):
        val = _clean_value(os.environ.get(k))
        if val:
            return val
    return ""


def get_configured_gemini_model() -> str:
    """Returns explicit GEMINI_MODEL override if set, otherwise cached/auto default."""
    explicit = get_env_value("GEMINI_MODEL")
    if explicit:
        return explicit.removeprefix("models/")
    key = get_gemini_api_key()
    if key and key in _MODEL_CACHE:
        return _MODEL_CACHE[key]
    return ""


def pick_gemini_model(api_key: str | None = None) -> str:
    """Selects explicit GEMINI_MODEL or returns the cached/fastest Flash model without blocking."""
    explicit = get_env_value("GEMINI_MODEL")
    if explicit:
        return explicit.removeprefix("models/")

    key = (api_key or get_gemini_api_key()).strip()
    if not key:
        return _PREFERRED_FLASH_MODELS[0]
    if key in _MODEL_CACHE:
        return _MODEL_CACHE[key]

    chosen = _PREFERRED_FLASH_MODELS[0]
    _MODEL_CACHE[key] = chosen
    return chosen


def extract_json_payload(raw_text: str) -> Any:
    """Parses JSON even if wrapped in markdown code fences."""
    cleaned = (raw_text or "").strip()
    if cleaned.startswith("```"):
        cleaned = re.sub(r"^```(?:json)?\s*", "", cleaned, flags=re.IGNORECASE)
        cleaned = re.sub(r"\s*```$", "", cleaned)
    return json.loads(cleaned.strip())


def call_gemini_generate(
    prompt: str,
    *,
    system_instruction: str | None = None,
    temperature: float = 0.0,
    timeout: float = 12.0,
    retries: int = 0,
    response_mime_type: str | None = None,
    api_key: str | None = None,
    model_id: str | None = None,
) -> tuple[str | None, str | None, str]:
    """
    Calls Gemini generateContent REST API safely.
    Returns (text, error_message, model_used).
    """
    key = (api_key or get_gemini_api_key()).strip()
    if not key:
        return None, "GEMINI_API_KEY is missing from .env.", ""

    model = (model_id or pick_gemini_model(key)).removeprefix("models/")
    explicit_override = bool(get_env_value("GEMINI_MODEL"))

    gen_cfg: dict[str, Any] = {"temperature": temperature}
    if response_mime_type:
        gen_cfg["responseMimeType"] = response_mime_type

    payload: dict[str, Any] = {
        "contents": [{"parts": [{"text": prompt}]}],
        "generationConfig": gen_cfg,
    }
    if system_instruction:
        payload["systemInstruction"] = {"parts": [{"text": system_instruction}]}

    last_err = "Unknown Gemini API error"
    tried_models: set[str] = set()
    for attempt in range(retries + 2):
        tried_models.add(model)
        url = f"https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent?key={key}"
        try:
            resp = _HTTP_SESSION.post(url, json=payload, timeout=timeout)
            if resp.status_code == 429 and attempt < retries:
                time.sleep(2 * (attempt + 1))
                continue
            if not resp.ok:
                try:
                    err_detail = resp.json().get("error", {}).get("message") or resp.text
                except Exception:
                    err_detail = resp.text

                if resp.status_code == 404 and not explicit_override and model_id is None:
                    suggested_match = re.search(r"models/([a-zA-Z0-9._-]+)", err_detail)
                    candidates = []
                    if suggested_match:
                        candidates.append(suggested_match.group(1))
                    candidates.extend(m for m in _PREFERRED_FLASH_MODELS if m not in tried_models)
                    next_model = next((c for c in candidates if c not in tried_models), None)
                    if next_model:
                        model = next_model
                        _MODEL_CACHE[key] = model
                        continue

                last_err = f"Could not reach Gemini (error {resp.status_code}): {err_detail[:240]}"
                return None, last_err, model

            _MODEL_CACHE[key] = model
            body = resp.json()
            candidates = body.get("candidates") or []
            if not candidates:
                return None, "Gemini did not send back a reply. Try again.", model
            parts = candidates[0].get("content", {}).get("parts") or []
            text = "".join(p.get("text", "") for p in parts).strip()
            if not text:
                return None, "Gemini sent back a blank reply. Try again.", model
            return text, None, model
        except Exception as exc:
            last_err = str(exc)
            if attempt < retries:
                time.sleep(1.5 * (attempt + 1))
                continue
            return None, last_err, model

    return None, last_err, model


def call_gemini_json(
    prompt: str,
    *,
    system_instruction: str | None = None,
    temperature: float = 0.0,
    timeout: float = 8.0,
    retries: int = 0,
    api_key: str | None = None,
    model_id: str | None = None,
) -> tuple[Any | None, str | None, str]:
    """Calls Gemini expecting structured JSON output and parses it defensively."""
    text, err, model = call_gemini_generate(
        prompt,
        system_instruction=system_instruction,
        temperature=temperature,
        timeout=timeout,
        retries=retries,
        response_mime_type="application/json",
        api_key=api_key,
        model_id=model_id,
    )
    if err or not text:
        return None, err, model
    try:
        return extract_json_payload(text), None, model
    except Exception as exc:
        return None, f"Could not read Gemini's reply: {exc}", model
