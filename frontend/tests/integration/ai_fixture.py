"""Serve Om's app with only the external Gemini transport replaced for this test."""
import json
import sys
from io import BytesIO
from pathlib import Path
from unittest.mock import patch

import uvicorn

root = Path(__file__).resolve().parents[3]
sys.path.insert(0, str(root / "ai_engine"))
from app.main import app


def gemini_reply(request, timeout):
    body = json.loads(request.data)
    assert body["generationConfig"]["responseJsonSchema"]["title"] == "Analysis"
    source = json.loads((root / "docs/fixtures/sample-request.json").read_text())["request"]
    prompt = body["contents"][0]["parts"][0]["text"]
    text = (root / "docs/sample-ai-response.json").read_text() if source in prompt else "{}"
    return BytesIO(json.dumps({"candidates": [{"content": {"parts": [{"text": text}]}}]}).encode())


if __name__ == "__main__":
    with patch("app.provider.urlopen", gemini_reply):
        uvicorn.run(app, host="127.0.0.1", port=18301)
