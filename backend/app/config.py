import json
import os
from pathlib import Path

from dotenv import load_dotenv

ROOT = Path(__file__).resolve().parents[1]
load_dotenv(ROOT / ".env")
DOCS = ROOT.parent / "docs"
DATABASE_URL = os.getenv("DATABASE_URL", "sqlite:///./briefready.db")
AI_MODE = os.getenv("AI_MODE", "demo")
AI_ENDPOINT = os.getenv("AI_ENDPOINT", "")
AI_TOKEN = os.getenv("AI_TOKEN", "")
AI_TIMEOUT_SECONDS = float(os.getenv("AI_TIMEOUT_SECONDS", "35"))
ORIGINS = os.getenv("CORS_ORIGINS", "http://localhost:5173,http://127.0.0.1:5173").split(",")


def contract(name):
    return json.loads((DOCS / name).read_text(encoding="utf-8"))
