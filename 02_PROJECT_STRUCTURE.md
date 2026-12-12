# Project structure

Paths below are relative to `BriefReady_Final/`.

```text
BriefReady_Final/
├── frontend/       React + Vite browser application
├── backend/        FastAPI application and SQLite persistence
├── ai_engine/      FastAPI analysis service and Gemini adapter
├── docs/           API contracts, examples and synthetic fixtures
├── specifications/ Original assignments and 33-feature registry
├── progress/       Contribution records, QA findings and fixes
└── 00–03 handover files
```

## Request path

```text
Browser frontend :5173
    -> backend :8000/api/v1
        -> SQLAlchemy / SQLite
        -> AI service :8001/analyze
            -> Gemini HTTPS API
```

The browser communicates with the backend. The backend owns application state and calls the AI service for analysis. The AI service returns an Analysis object directly. Both Python services define an `app` package, so launch each in its own working directory and process.

## Backend map

| File | Responsibility |
|---|---|
| `backend/app/main.py` | App startup, CORS, sanitized validation errors, account-session authorization and project routes |
| `backend/app/auth.py` | Registration/login/logout, password hashing, account/session tables and session expiry |
| `backend/app/config.py` | Loads backend `.env`, configuration and shared-doc paths |
| `backend/app/db.py` | Project aggregates, immutable snapshots, atomic revision checks and deletion |
| `backend/app/schemas.py` | Request models and AI contract models |
| `backend/app/services/ai.py` | Demo data or authenticated HTTP call to Om's service; response validation and error mapping |
| `backend/app/services/domain.py` | Evidence checks, readiness, brief/checklist derivation, clarification lifecycle, risks, scope comparison and Markdown |
| `backend/tests/test_api.py` | Functional, contract, authentication, concurrency and regression checks |
| `backend/tests/test_http_integration.py` | Backend-to-HTTP-service verification with synthetic responses |

SQLite contains `projects`, `snapshots`, `accounts` and `account_sessions`. Tables are created at backend startup. New schema changes need explicit migration planning. The default database path is relative to the backend working directory.

## AI service map

| File | Responsibility |
|---|---|
| `ai_engine/app/main.py` | `/health`, `POST /analyze`, optional service-token verification and safe errors |
| `ai_engine/app/provider.py` | Gemini HTTPS request, simplified generation schema, bounded transient retries and full local validation |
| `ai_engine/app/prompts.py` | Extraction rules, source wording and untrusted-input handling |
| `ai_engine/app/models.py` | Analysis models, ID/reference constraints and evidence checks |
| `ai_engine/tests/test_service.py` | Provider, prompt, model and endpoint tests |

The provider reads `docs/ai-analysis.schema.json` from the project root. Keep the sibling `docs/` directory available when deploying the AI service.

## Frontend map

| File/directory | Responsibility |
|---|---|
| `frontend/src/main.jsx` | Signup/login, tab-session restoration, navigation and workspace shell |
| `frontend/src/lib/api.js` | Backend calls, bearer session headers and error messages |
| `frontend/src/lib/drafts.jsx` | In-memory drafts and opt-in tab recovery |
| `frontend/src/lib/model.js` | Display helpers, source highlighting, copy text and snapshot differences |
| `frontend/src/views/Projects.jsx` | Project listing, creation and deletion |
| `frontend/src/views/Analysis.jsx` | Requirements, evidence and readiness views |
| `frontend/src/views/Review.jsx` | Questions, pending/approved answers and risk review |
| `frontend/src/views/Impact.jsx` | React Flow dependency graph and summary |
| `frontend/src/views/Brief.jsx` | Brief title/notes editing, clipboard actions and exports |
| `frontend/src/views/History.jsx` | Baseline approval, scope comparison and version comparison |
| `frontend/src/components/` | Shared UI components and button primitives |
| `frontend/src/styles.css` | Layout, responsive rules, themes and print styles |
| `frontend/src/Preview.jsx` | Development-only offline sample preview |
| `frontend/vite.config.js` | Build/dev setup and development fixture plugin |
| `frontend/tests/` | Client contract, browser and combined-service tests |

## Contracts and reference material

- `docs/openapi.json` describes current backend endpoints, including local accounts.
- `docs/ai-analysis.schema.json` describes the AI response boundary.
- `docs/api-guide.md` summarizes request behavior and account sessions.
- `docs/sample-ai-response.json` and `docs/fixtures/` provide labelled synthetic examples.
- `docs/CONTRACT_CHANGES.md` records the combined account-login extension.
- `progress/YASH_PROGRESS.md` ends with the latest QA remediation record.

Keep `docs/` beside the modules. Its fixtures are read by tests, the backend demo and Vite's development preview.
