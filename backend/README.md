# BriefReady backend

Yash Khavle's FastAPI subsystem implements the shared v0.1 contract. Keep this directory beside the kit's `docs/` during integration. The public sample and demo analysis load the published synthetic request and AI example from that directory. The API generates its own project state, identifiers, timestamps, scores and revision snapshots.

## Run locally on Windows

From this `backend/` directory, the environment prepared in Yash's kit can run the server directly.

```powershell
..\.venv\Scripts\python.exe -m uvicorn app.main:app --reload
```

On another machine, use Python 3.11 or 3.12. Run these commands from `backend/`.

```powershell
py -3.12 -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
if (!(Test-Path .env)) { Copy-Item .env.example .env }
.\.venv\Scripts\python.exe -m uvicorn app.main:app --reload
```

Open [Swagger](http://127.0.0.1:8000/docs) and check [health](http://127.0.0.1:8000/health). Create an account or sign in through the frontend. For Swagger, call the register or login endpoint and enter its returned session credential in Authorize.

## Integration

Sahil's frontend calls port 8000. The default CORS origins accept localhost and 127.0.0.1 on port 5173. The shared API guide and OpenAPI file in the kit's `docs/` define the frontend interface. Use the full state and revision returned after each mutation. On a 409, reload the project and review the change before retrying.

In demo mode, GET `/api/v1/sample` supplies the one supported synthetic request. In HTTP mode, the backend sends the exact original request to Om's service. Om's service may send that text to an external AI provider. Inform users before submitting confidential requests. Set `AI_MODE=http`, `AI_ENDPOINT=http://127.0.0.1:8001/analyze`, and optionally `AI_TOKEN` and `AI_TIMEOUT_SECONDS`. Provider credentials belong to Om's server. An unavailable or invalid response leaves the project at its previous revision.

SQLAlchemy stores project aggregates and immutable snapshots in SQLite. Each update checks the expected revision at write time and saves the new state and snapshot in one transaction. Deleting a project removes its snapshots. For clarifications, record a specific client answer and approve it only after human confirmation. Resolve linked risks through the separate review operation.

## Verify

```powershell
..\.venv\Scripts\python.exe -m pytest -q
```

Use `.\.venv\Scripts\python.exe` for a fresh installation following the instructions above. Tests use temporary SQLite databases, the team's labelled fixtures, simulated failures, and a local HTTP stand-in for Om's service. The contract test compares generated OpenAPI and AI schema with the published JSON.

## Deployment and limitations

For a team deployment, keep `backend/` and sibling `docs/` together. Use `backend/` as the working directory, install `requirements.txt`, then run `python -m uvicorn app.main:app --host 0.0.0.0 --port $PORT` on a POSIX host with a configured port. Mount a persistent disk for SQLite and point `DATABASE_URL` at it. Set `CORS_ORIGINS` to the actual frontend origin. Set private AI settings through the hosting environment. Public deployment requires HTTPS, production authentication, rate limits, retention and safe logging. Workspace bearer tokens provide prototype isolation.

The baseline uses fixed readiness weights, exact normalized scope comparison, and title/notes editing. Source and reference checks catch mechanical errors. Flagged contradictions and explicit qualifying language require review. Semantic accuracy, answer adequacy, and live provider behavior require Om's service and human review. Changes to category applicability, semantic reassessment or item-level editing require team agreement on the interface.
