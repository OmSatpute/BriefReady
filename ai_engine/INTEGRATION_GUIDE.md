# Om AI service — integration handoff

## What this part does

This is the AI analysis service owned by Om. It accepts the client's original request, asks Gemini to extract requirements and analysis, validates the result, and returns the shared `Analysis` JSON object. It does not store projects, assign backend UUIDs, calculate readiness, or provide frontend UI.

## File map

```text
ai_engine/
├── app/
│   ├── main.py          FastAPI routes: POST /analyze and GET /health
│   ├── models.py        Pydantic models and contract/evidence checks
│   ├── prompts.py       System instructions and safe request encoding
│   └── provider.py      Gemini REST call and provider response parsing
├── tests/
│   └── test_service.py  Offline contract and mocked-provider checks
├── .env.example         Environment variable names; no secrets
├── .gitignore           Ignores local secrets, venv, and Python cache
├── requirements.txt     Runtime dependencies
└── README.md            Setup and run instructions
```

The shared contract is in `../docs/ai-analysis.schema.json`; the sample is `../docs/sample-ai-response.json`.

## Integration contract (Yash → Om)

- URL: `POST http://127.0.0.1:8001/analyze`
- Request body: `{ "request": "<exact original client request>" }`
- Success body: the `Analysis` object directly—no envelope or Markdown.
- The AI service uses local IDs; Yash assigns persistent IDs and remaps references.
- If Yash configures `AI_TOKEN`, configure the same value as Om's `AI_TOKEN`. Om then requires `Authorization: Bearer <token>`.
- Errors: `401` invalid service token, `422` invalid request, `502` malformed or contract-invalid model result, `503` provider unavailable. There is no fabricated fallback result.

Sahil's frontend must call Yash's backend only; it must not call this AI service or Gemini directly.

## Contract checks

The response uses the shared field names, categories, statuses, risk types, and priorities. Extra fields are rejected. Local checks enforce unique IDs, valid requirement references, non-duplicate questions, and exact source substrings for confirmed/unclear evidence. Missing requirements must have `evidence: null`. Risk and dependency findings are suggestions; Yash owns persistent state, approval, and readiness.

## Configuration and run

Set `GEMINI_API_KEY` in the service environment. `GEMINI_MODEL` defaults to `gemini-3.8-flash`; `AI_TIMEOUT_SECONDS` defaults to 35; `AI_TOKEN` is optional. Keep secret values out of source control.

From this folder, install `requirements.txt`, then run:

```powershell
uvicorn app.main:app --host 127.0.0.1 --port 8001
```

Yash should point its backend `AI_ENDPOINT` to `http://127.0.0.1:8001/analyze` and set `AI_MODE=http`.

## Verification and current limits

Run offline checks with `python -m unittest discover -s tests -v`. The current suite has 13 passing tests and mocks provider responses; it does not call Gemini. Live model accuracy and an HTTP integration run against Yash's backend still need verification. Semantic entailment cannot be guaranteed by an exact quote check alone.
