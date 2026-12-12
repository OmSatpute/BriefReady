"""Minimal Gemini REST adapter; credentials remain in the server environment."""

from __future__ import annotations

import json
import os
import time
from pathlib import Path
from urllib.error import HTTPError, URLError
from urllib.parse import quote
from urllib.request import Request, urlopen

from .models import Analysis
from .prompts import SYSTEM_INSTRUCTIONS, build_prompt


class ProviderUnavailable(RuntimeError):
    """The configured model could not be reached or did not accept the request."""


class InvalidProviderResponse(RuntimeError):
    """The provider returned an incomplete or non-JSON result."""


def _schema_path() -> Path:
    return Path(__file__).resolve().parents[2] / "docs" / "ai-analysis.schema.json"


def _provider_schema() -> dict:
    try:
        schema = json.loads(_schema_path().read_text(encoding="utf-8"))
        return _generation_schema(schema)
    except (OSError, json.JSONDecodeError) as exc:
        raise ProviderUnavailable("Shared AI schema could not be loaded") from exc


def _generation_schema(value):
    """Keep Gemini's grammar small; Analysis enforces all contract limits locally."""
    if isinstance(value, dict):
        return {key: _generation_schema(item) for key, item in value.items()
                if key not in {"maxLength", "minLength", "maxItems", "minItems"}}
    if isinstance(value, list):
        return [_generation_schema(item) for item in value]
    return value


def _extract_text(payload: dict) -> str:
    try:
        candidate = payload["candidates"][0]
        parts = candidate["content"]["parts"]
        text_parts = [part["text"] for part in parts if isinstance(part.get("text"), str)]
        if not text_parts:
            raise KeyError("text")
        return "".join(text_parts)
    except (KeyError, IndexError, TypeError) as exc:
        raise InvalidProviderResponse("Model returned no analysis text") from exc


def request_analysis(client_request: str) -> Analysis:
    api_key = os.getenv("GEMINI_API_KEY", "").strip()
    if not api_key:
        raise ProviderUnavailable("GEMINI_API_KEY is not configured")

    model = os.getenv("GEMINI_MODEL", "gemini-3.8-flash").strip()
    timeout_raw = os.getenv("AI_TIMEOUT_SECONDS", "35")
    try:
        timeout = max(1.0, min(float(timeout_raw), 120.0))
    except ValueError as exc:
        raise ProviderUnavailable("AI_TIMEOUT_SECONDS must be numeric") from exc

    endpoint = (
        "https://generativelanguage.googleapis.com/v1beta/models/"
        f"{quote(model, safe='')}:generateContent"
    )
    body = {
        "systemInstruction": {"parts": [{"text": SYSTEM_INSTRUCTIONS}]},
        "contents": [{"role": "user", "parts": [{"text": build_prompt(client_request)}]}],
        "generationConfig": {
            "temperature": 0.1,
            "responseMimeType": "application/json",
            "responseJsonSchema": _provider_schema(),
        },
    }
    request = Request(
        endpoint,
        data=json.dumps(body, ensure_ascii=False).encode("utf-8"),
        headers={"Content-Type": "application/json", "x-goog-api-key": api_key},
        method="POST",
    )

    raw = _request_with_retry(request, timeout)

    try:
        envelope = json.loads(raw)
        text = _extract_text(envelope)
        analysis = Analysis.model_validate_json(text)
    except (json.JSONDecodeError, InvalidProviderResponse, ValueError) as exc:
        raise InvalidProviderResponse("Model response was not valid contract JSON") from exc
    return analysis


def _request_with_retry(request, timeout):
    deadline = time.monotonic() + timeout
    for attempt in range(3):
        remaining = deadline - time.monotonic()
        if remaining <= 0:
            break
        try:
            with urlopen(request, timeout=remaining) as response:
                return response.read()
        except HTTPError as exc:
            if exc.code not in {429, 500, 502, 503, 504}:
                raise ProviderUnavailable(f"Gemini request failed with HTTP {exc.code}") from None
        except (TimeoutError, URLError, OSError):
            pass
        delay = 2 ** attempt
        if attempt == 2 or deadline - time.monotonic() <= delay:
            break
        time.sleep(delay)
    raise ProviderUnavailable("Gemini remains unavailable after bounded retries.")
