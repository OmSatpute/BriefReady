# Om — AI Engineering progress

Status: initial AI service implementation is present; integration and live-model evaluation remain pending.

## Current task
- Assigned feature / phase: Round 2 AI service, extraction contract, evidence checks, risk/conflict analysis, questions, and decision-impact suggestions.
- Status: implemented locally in `ai_engine/`; no code was present in the kit before this work.
- Files changed: `ai_engine/app/main.py`, `models.py`, `prompts.py`, `provider.py`, `ai_engine/tests/test_service.py`, `ai_engine/requirements.txt`, `ai_engine/.env.example`, `ai_engine/.gitignore`, `ai_engine/README.md`, `ai_engine/INTEGRATION_GUIDE.md`, and this progress log.
- Tests run and actual results: `python -m unittest discover -s tests -v` — 13 tests passed. Provider responses and failures are mocked; no live Gemini call was made.
- Known limitations / blockers: the service uses Gemini only; live generation, provider quota behavior, accuracy across project types, and HTTP integration against Yash's running backend remain unverified. Exact quotation and reference integrity are checked locally; semantic entailment still needs evaluation.
- Contract compatibility / proposed changes: implements the existing `POST /analyze` request and direct `Analysis` response using the unchanged `docs/ai-analysis.schema.json`. No contract changes proposed.
- Environment / dependency changes: added FastAPI, Pydantic v2, and Uvicorn runtime requirements. Gemini access is configured through `GEMINI_API_KEY`; optional `AI_TOKEN` protects the service when configured. No key values are stored in files.
- Significant AI assistance / reused material: significant AI coding assistance. No starter source code was present or reused. Gemini is an external AI service and request text is transmitted to it for analysis.
- Next step: install dependencies, run the service on `127.0.0.1:8001`, then coordinate a synthetic contract call with Yash and evaluate edge cases before claiming acceptance criteria.

## Completed work
### 2026-12-10 — Initial AI service implementation

- Added a FastAPI `POST /analyze` endpoint, optional bearer-token check, Gemini REST adapter, JSON-schema response mode, and explicit 502/503 failures without synthetic fallback.
- Added strict Pydantic schema models plus checks for unique IDs, resolvable references, duplicate questions, and exact evidence substrings; missing items require null evidence.
- Added a prompt for faithful extraction, uncertainty, negation, project-type-aware gaps, conflict/risk detection, prioritized questions, and inferred impact dependencies.
- Added run/configuration handoff notes. Shared contracts were left unchanged.
- `python -m unittest discover -s tests -v` completed with 13 passing tests, covering contract validation, prompt safety, mocked Gemini success/malformed/upstream failures, and route-handler status behavior. No live provider requests were made; semantic accuracy and backend HTTP integration are unverified.

### 2026-12-10 — Integration handoff

- Added `ai_engine/INTEGRATION_GUIDE.md` with the Om folder map, service contract, teammate boundaries, configuration, run command, test command, and remaining verification limits. Linked it from the AI service README.

## Handover
- Source location: `ai_engine/` in this kit.
- Setup / run commands: see `ai_engine/README.md`; run `uvicorn app.main:app --host 127.0.0.1 --port 8001` from that directory.
- Environment variable names (no values or secrets): `GEMINI_API_KEY`, `GEMINI_MODEL`, `AI_TIMEOUT_SECONDS`, optional `AI_TOKEN`.
- Test commands and verified results: `python -m unittest discover -s tests -v` — 13 passed; all provider interactions were mocked.
- Contract baseline or approved revision: kit's unchanged backend starter v0.1 schema at `docs/ai-analysis.schema.json`.
- Remaining integration dependencies: Yash's backend must point `AI_ENDPOINT` to `http://127.0.0.1:8001/analyze`; if using `AI_TOKEN`, configure the same private token in both services. Confirm structured-output compatibility and analyze synthetic/edge-case requests before live use.
