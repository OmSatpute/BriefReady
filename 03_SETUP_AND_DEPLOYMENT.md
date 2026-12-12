# Setup and deployment

This guide covers the existing project. The planned deployment is Vercel for the frontend, Render for the backend and AI services, and Supabase for PostgreSQL. The hosted services still need to be created and verified.

## Fresh Windows installation

Use Python 3.12 and Node 24, matching the tested environment. From the project root:

```powershell
py -3.12 -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r backend/requirements.txt -r ai_engine/requirements.txt
cd frontend
npm.cmd exec --yes --package=pnpm@11.25.0 -- pnpm install --frozen-lockfile
```

The npm command invokes the version of pnpm used for the existing lockfile. On Windows, `npm.cmd` avoids the PowerShell script-policy issue encountered with `npm.ps1`. After installation, run package scripts with `npm.cmd run ...`.

## Local environment files

Create these files privately on the destination machine. Preserve any existing values that belong to that environment. The following examples contain placeholders.

**backend/.env**

```dotenv
DATABASE_URL=sqlite:///./briefready.db
AI_MODE=http
AI_ENDPOINT=http://127.0.0.1:8001/analyze
AI_TOKEN=REPLACE_WITH_SHARED_RANDOM_SERVICE_SECRET
AI_TIMEOUT_SECONDS=75
CORS_ORIGINS=http://localhost:5173,http://127.0.0.1:5173
```

**ai_engine/.env**

```dotenv
GEMINI_API_KEY=REPLACE_WITH_OWNER_GEMINI_API_KEY
GEMINI_MODEL=REPLACE_WITH_MODEL_AVAILABLE_TO_YOUR_API_KEY
AI_TIMEOUT_SECONDS=60
AI_TOKEN=REPLACE_WITH_SHARED_RANDOM_SERVICE_SECRET
```

**frontend/.env**

```dotenv
VITE_API_BASE_URL=http://127.0.0.1:8000/api/v1
```

Generate a service secret locally from the root with `.\.venv\Scripts\python.exe -c "import secrets; print(secrets.token_urlsafe(32))"` and set the same value in both Python services. The frontend needs only the public backend URL. The Gemini key belongs in the AI service environment.

The AI model and key have not been verified with a live provider request in this project. Google currently requires prior Gemini 2.5 model usage for access to `gemini-2.5-flash-lite`; confirm that your key can use the selected model before release, or choose a currently available model in AI Studio.

For an offline sample demonstration, use `AI_MODE=demo` in the backend. Select **Use synthetic sample** in the UI. HTTP mode is required for live Gemini requests.

## Start locally

Open three terminals at the project root.

**AI service**

```powershell
cd ai_engine
..\.venv\Scripts\python.exe -m uvicorn app.main:app --env-file .env --port 8001
```

**Backend**

```powershell
cd backend
..\.venv\Scripts\python.exe -m uvicorn app.main:app --port 8000
```

**Frontend**

```powershell
cd frontend
npm.cmd run dev
```

Open http://localhost:5173 and create an account. The backend loads its `.env` automatically. The AI service loads its file through `--env-file .env`. Restart services after configuration changes.

## Deployment layout

The project folder is a monorepo: `backend/`, `ai_engine/`, `frontend/`, and `docs/` must stay together. Create a GitHub repository with this folder as its root. The root `.gitignore` excludes local `.env` files, the Python environment, dependency folders, build output, and SQLite files. Review the files staged for upload and never publish database passwords, AI keys, or service tokens.

Create two Render Web Services from the repository, both with the repository root as their root directory so the shared `docs/` directory remains available. Use these commands:

| Render service | Build command | Start command |
|---|---|---|
| Backend | `pip install -r backend/requirements.txt` | `cd backend && uvicorn app.main:app --host 0.0.0.0 --port $PORT` |
| AI engine | `pip install -r ai_engine/requirements.txt` | `cd ai_engine && uvicorn app.main:app --host 0.0.0.0 --port $PORT` |

For a Render Free deployment, create both as public Web Services. The AI service must be reachable by the backend; set the same random `AI_TOKEN` in both Render services to protect `/analyze`. The AI service's `/health` remains available for health checks.

Set these values in the Render service environments, not in committed files:

| Service | Environment variables |
|---|---|
| Backend | `DATABASE_URL` with the Supabase PostgreSQL connection URL using `postgresql+psycopg://`; `AI_MODE=http`; `AI_ENDPOINT=https://<ai-service>.onrender.com/analyze`; `AI_TOKEN`; `CORS_ORIGINS=https://<vercel-domain>`; `AI_TIMEOUT_SECONDS` |
| AI engine | `GEMINI_API_KEY`; `GEMINI_MODEL`; matching `AI_TOKEN`; `AI_TIMEOUT_SECONDS` |

The backend creates its tables on startup when the Supabase database is empty. Pointing it at Supabase does not copy records from any local SQLite database. If there is local data to preserve, migrate it separately before switching users over. Keep the Supabase database URL on the backend only; the browser should call FastAPI, not Supabase directly.

Create the Vercel project from the same repository and set its Root Directory to `frontend/`. Set `VITE_API_BASE_URL=https://<backend-service>.onrender.com/api/v1` in Vercel and rebuild after changing it. After Vercel supplies the production domain, set backend `CORS_ORIGINS` to that exact origin. The Vite fixture plugin is development-only; production serves the built frontend from `frontend/dist/`.

The keep-alive workflow is in `.github/workflows/render-keepalive.yml`. After both Render services exist, set the GitHub Actions repository variables `BACKEND_HEALTH_URL` and `AI_HEALTH_URL` to their public `/health` URLs. See [the keep-alive setup notes](docs/render-keepalive.md). The workflow does not increase Render's 750 shared free instance hours.

Public release still needs login throttling, deployment-level HTTPS and safe logging, backup/retention decisions and authentication review. Email verification and password recovery are unfinished. Credentials and project data should be reviewed before including any local database in a deployment.

## Release checks

Run these from the indicated directories. Windows commands are shown.

| Directory | Command |
|---|---|
| `backend/` | `..\.venv\Scripts\python.exe -m pytest -q` |
| `ai_engine/` | `..\.venv\Scripts\python.exe -m unittest discover -s tests -q` |
| `frontend/` | `npm.cmd test` |
| `frontend/` | `npm.cmd run build` |
| `frontend/` | `npm.cmd exec -- playwright install chromium --only-shell` |
| `frontend/` | `npm.cmd run test:ui` |
| `frontend/` | `npm.cmd exec -- playwright test -c playwright.integration.config.js` |

Latest recorded results are 28 backend tests, 15 AI-service tests, 10 frontend contract tests, 6 browser tests and 2 combined integration tests passing. Combined integration substitutes a synthetic Gemini response. A live provider check is a separate release step.

Verify deployed `/health` on both Python services. Backend health should report the intended AI mode. Then create an account, create a project, analyze synthetic input, approve a specific clarification, export Markdown, refresh, sign out and sign back in. Verify that projects survive a backend restart. This checks persistence on the actual hosting platform.

## Troubleshooting

| Symptom | Check |
|---|---|
| Frontend cannot connect | Backend URL, server availability, HTTPS and exact CORS origin |
| Signup/login fails after a restart | Backend `DATABASE_URL`, Supabase connectivity, and database permissions |
| Backend reports demo mode | Backend environment and process restart |
| AI returns 503 | AI-service health, matching service token, Gemini key/model/quota and provider availability |
| AI returns 502 | Response failed schema, evidence or reference validation; inspect sanitized diagnostics and retry explicitly |
| Dependency/schema files missing | Root `docs/` must remain beside the Python modules |
| Old URL remains in the frontend | Rebuild after updating `VITE_API_BASE_URL` |
| Port already in use | Identify the existing process before starting another service |

The provider retries transient errors at most three times within its timeout. Persistent failures still reach the user as errors. Invalid analysis preserves the prior project revision so a retry remains possible.
