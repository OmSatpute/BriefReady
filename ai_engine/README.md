# Om's BriefReady AI service

This standalone FastAPI service implements the existing Om → Yash contract. It receives only `{ "request": "<exact original request>" }` at `POST /analyze` and returns the `Analysis` object directly. It has no project database, project IDs, readiness calculation, or browser-facing provider calls.

For the folder map and teammate handoff, see [INTEGRATION_GUIDE.md](INTEGRATION_GUIDE.md).

## Run locally

Use Python 3.11 or newer. From this directory:

```powershell
python -m venv .venv
.venv\Scripts\Activate.ps1
pip install -r requirements.txt
$env:GEMINI_API_KEY = "your-local-key"
$env:GEMINI_MODEL = "gemini-3.8-flash"
uvicorn app.main:app --host 127.0.0.1 --port 8001
```

The default model is configurable with `GEMINI_MODEL`. Keep `GEMINI_API_KEY` out of source control. If the backend sets `AI_TOKEN`, set the same private value in this service; the service then requires `Authorization: Bearer <AI_TOKEN>`. `AI_TIMEOUT_SECONDS` defaults to 35 seconds. A provider outage returns HTTP 503; malformed JSON, schema errors, invalid references, duplicate IDs, or non-exact evidence return HTTP 502. No synthetic fallback is generated.

`GET /health` reports process liveness. `POST /analyze` is the integration endpoint. The request text is sent to Google's Gemini API for analysis; do not send confidential client text unless the project has disclosed and approved that processing.

Run the offline contract and route-handler checks from this directory with `python -m unittest discover -s tests -v`. The suite uses synthetic requests and mocks the provider; it does not call Gemini.

## Contract and validation

The service reads the unchanged shared schema at `../docs/ai-analysis.schema.json`. Pydantic rejects extra fields and invalid enums/lengths. Local integrity checks verify unique IDs, resolvable references, non-duplicate questions, and exact evidence substrings. The model prompt treats request text as untrusted data, asks it to preserve negation and uncertainty, and forbids unsupported claims. Semantic interpretation still requires evaluation; a quote matching the source does not alone prove a correct interpretation.

## Dependencies and disclosure

Runtime dependencies are FastAPI, Pydantic, and Uvicorn. Gemini calls use Python's standard-library HTTPS client; the API key is sent in a request header and is never returned in service errors. This implementation was created with significant AI coding assistance. No starter source code was present in the workspace, so none was reused.
