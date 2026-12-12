"""HTTP entry point for the Om-owned analysis service."""

from __future__ import annotations

import hmac
import os

from fastapi import FastAPI, Header, HTTPException
from pydantic import BaseModel, ConfigDict, Field, field_validator

from .models import Analysis
from .provider import InvalidProviderResponse, ProviderUnavailable, request_analysis

app = FastAPI(
    title="BriefReady AI Analysis Service",
    version="0.1.0",
    description="Om's contract-compatible analysis service for the BriefReady backend.",
)


class AnalyzeRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")
    request: str = Field(min_length=1)

    @field_validator("request")
    @classmethod
    def request_must_contain_text(cls, value: str) -> str:
        if not value.strip():
            raise ValueError("request must contain non-whitespace text")
        return value


@app.get("/health")
async def health() -> dict[str, str]:
    return {"status": "ok"}


@app.post("/analyze", response_model=Analysis)
def analyze(
    body: AnalyzeRequest,
    authorization: str | None = Header(default=None),
) -> Analysis:
    expected_token = os.getenv("AI_TOKEN", "").strip()
    if expected_token:
        supplied = authorization.removeprefix("Bearer ") if authorization else ""
        if not authorization or not authorization.startswith("Bearer ") or not hmac.compare_digest(
            supplied, expected_token
        ):
            raise HTTPException(status_code=401, detail="Invalid AI service token")

    try:
        # FastAPI runs synchronous route handlers in its worker thread pool, so
        # the blocking standard-library HTTPS client does not block the event loop.
        analysis = request_analysis(body.request)
        analysis.validate_evidence(body.request)
        return analysis
    except ProviderUnavailable:
        raise HTTPException(status_code=503, detail="AI analysis provider is unavailable") from None
    except (InvalidProviderResponse, ValueError):
        raise HTTPException(status_code=502, detail="AI provider returned an invalid analysis") from None
