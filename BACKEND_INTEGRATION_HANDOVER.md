# BriefReady v0.1 — Yash Khavle’s backend integration handover

Historical member handover. The combined project now uses email and password accounts. See the [current setup](README.md) and [account API](docs/api-guide.md) for authentication.

Yash’s FastAPI backend sits between Sahil’s React frontend and Om’s AI service. Sahil sends user actions to FastAPI and displays the state it returns. Om receives the original request from FastAPI and returns structured analysis. Yash’s backend validates that analysis, assigns persistent IDs, calculates readiness and saves each revision.

## Where each part belongs

Use this layout when the team assembles the project. Paths in this guide are relative to the kit root.

```text
BriefReady/
├── frontend/     Sahil’s React app                 localhost:5173
├── backend/      Yash’s FastAPI app                127.0.0.1:8000
├── ai_engine/    Om’s HTTP analysis service        127.0.0.1:8001
└── docs/         Shared v0.1 contracts and synthetic fixtures
```

Take `backend/` from this kit. Keep `docs/` beside it because the backend loads the demo sample from that location and its tests read the contracts there. Compare the team’s copies against [the baseline hashes](docs/CONTRACT_BASELINE.json) and check [the contract change log](docs/CONTRACT_CHANGES.md) before reconciling differences. Bring in each teammate’s source from their own kit. Keep local environments, private `.env` files and SQLite databases out of the handoff.

| If you need to find… | Open this file |
|---|---|
| The frontend’s routes, request bodies and errors | [API guide](docs/api-guide.md) and [OpenAPI contract](docs/openapi.json) |
| Om’s exact response fields, enums and limits | [AI schema](docs/ai-analysis.schema.json) and [synthetic response](docs/sample-ai-response.json) |
| Full project responses before and after each action | [Fixture guide](docs/fixtures/README.md) |
| FastAPI entry point, routes, bearer authentication and CORS | [app/main.py](backend/app/main.py) |
| Environment settings, shared-doc paths and setup | [app/config.py](backend/app/config.py), [.env.example](backend/.env.example), [requirements.txt](backend/requirements.txt) and [backend README](backend/README.md) |
| Request validation and AI response models | [app/schemas.py](backend/app/schemas.py) |
| Outbound HTTP call to Om, demo mode and AI error mapping | [app/services/ai.py](backend/app/services/ai.py) |
| Evidence, readiness, clarification approval, risk review, brief, checklist, scope comparison and Markdown rendering | [app/services/domain.py](backend/app/services/domain.py) |
| Workspace isolation, SQLite transactions and immutable snapshots | [app/db.py](backend/app/db.py) |
| Executable examples and last recorded results | [API tests](backend/tests/test_api.py), [HTTP adapter integration test](backend/tests/test_http_integration.py) and [Yash’s progress log](progress/YASH_PROGRESS.md) |

## Connect the services

1. **Start Om’s service** using his kit’s instructions. It must accept `POST /analyze` on port 8001. FastAPI sends `{"request":"<exact original request>"}`. Return the Analysis JSON object directly. Use response-local IDs, valid references, lowercase enums and exact source quotations. For missing requirements, use null evidence. Yash’s backend sends unsupported wording to clarification and remaps local IDs before saving.
2. **Configure Yash’s backend** in `backend/.env`. For the live connection, set `AI_MODE=http` and `AI_ENDPOINT=http://127.0.0.1:8001/analyze`. If Om expects bearer authentication, configure the matching `AI_TOKEN` on the servers. Provider credentials belong on Om’s service. Restart FastAPI after changing its environment.
3. **Start FastAPI from the backend directory.** In Yash’s prepared Windows kit, run the commands below from the kit root. On a fresh checkout, follow the virtual-environment and dependency steps in the backend README. Check [health](http://127.0.0.1:8000/health) for the selected AI mode and open [Swagger](http://127.0.0.1:8000/docs) to exercise the API. A successful analysis request verifies the connection to Om.

   ```powershell
   cd backend
   ..\.venv\Scripts\python.exe -m uvicorn app.main:app --reload
   ```

4. **Start Sahil’s frontend** using his kit’s instructions. Point its API client at `http://127.0.0.1:8000/api/v1`. Both `http://localhost:5173` and `http://127.0.0.1:5173` are allowed by default. For project routes, send `Authorization: Bearer <private workspace token>` and reuse that token to access the same projects. The token must be random, 32–128 characters with no whitespace. Keep it out of the frontend bundle. The server-to-server `AI_TOKEN` is a separate credential.

These loopback addresses assume all three processes run on one machine. If the team runs them on separate machines, use an AI address reachable from FastAPI, a backend address reachable from the browser, and the browser’s exact frontend origin in `CORS_ORIGINS`.

## First end-to-end check

Start with `AI_MODE=demo` to verify Sahil’s frontend against the fixed synthetic example. The first request below is public. Use the same workspace token for the remaining steps. In the table, `P` means `/api/v1/projects/{pid}`, using the project ID returned at creation.

| Step | Call | Expected result |
|---|---|---|
| Get sample and create | `GET /api/v1/sample`, then `POST /api/v1/projects` with `title` and the returned `request` | Full project at revision 0 |
| Analyze | `POST P/analyze` with `{"expected_revision":0}` | Revision 1, readiness 40.0, two confirmed deliverables |
| Draft deadline answer | `POST P/clarifications` with latest `expected_revision`, returned deadline `question_id` and `answer` set to “Deliver by 20 December 2026” | Answer is pending. Readiness stays at 40.0 |
| Approve synthetic answer | `POST P/clarifications/approve` with latest `expected_revision`, returned `clarification_id` and `client_confirmed: true` | Readiness reaches 45.0. The critical risk still needs explicit review |
| Inspect outputs | `GET P/brief`, `GET P/checklist`, `GET P/versions` and `GET P/export` | Confirmed content, revision history and Markdown agree with the fixtures |

Then switch the backend to `AI_MODE=http`, restart it and create a **fresh project**. Analysis runs once per project. Submit a request through Sahil’s UI, verify that Om receives the original text, and check that the returned project has `analysis_mode: "http"`. The fixed scores above belong to the demo fixture.

## Rules the frontend relies on

- Use returned backend IDs and the latest revision for updates. On HTTP 409, reload and review before retrying. A repeated analysis also returns 409.
- Render the returned score, blockers, brief and checklist. A pending answer leaves confirmed scope unchanged. Only explicit human approval updates clarification provenance, and risk closure has its own review action.
- Original-request evidence uses Unicode code-point offsets with an exclusive end. For client-clarification evidence, follow the approved answer IDs. Manual notes stay separate from confirmed requirements.
- HTTP 401 indicates a missing or malformed workspace token. HTTP 404 covers absent or inaccessible projects. HTTP 422 covers invalid input or transitions, 502 invalid AI output, and 503 unavailable analysis or demo-input mismatch.

## Verification boundary

Yash’s last recorded audit passed **21 Pytest cases** and **5 Newman assertions**. It covered all 24 documented API operations and exercised the HTTP adapter with a synthetic service. From Yash’s prepared `backend/` directory, rerun `..\.venv\Scripts\python.exe -m pytest -q`.

The combined frontend and live AI service still need a team run. v0.1 supports title and notes edits, fixed-weight readiness and normalized exact-text scope comparison. Per-item editing, category applicability and semantic reassessment require agreement across the three modules before changing the contract. See [Yash’s assignment](specifications/Yash_Khavle_Backend.md) and the [team integration instructions](AGENTS.md).
