# BriefReady Intelligence

Sahil’s React frontend (`frontend/`, port 5173) calls Yash’s FastAPI backend (`backend/`, port 8000). In HTTP mode the backend calls Om’s analysis service (`ai_engine/`, port 8001), which sends the request to Gemini. The backend owns the SQLite database, revision history, clarification approvals and readiness calculation. The three modules use the same [API guide](docs/api-guide.md) and [AI response schema](docs/ai-analysis.schema.json).

## Run on this Windows machine

The root Python environment and frontend dependencies are installed. Open each terminal at `BriefReady_Final`.

**Terminal 1 — backend.** For the built-in demo, run:

```powershell
cd backend
..\.venv\Scripts\python.exe -m uvicorn app.main:app --port 8000
```

**Terminal 2 — frontend.**

```powershell
cd frontend
npm.cmd run dev
```

Open [the workspace](http://localhost:5173) and choose **Create an account**. Enter your email and a password of at least eight characters. Accounts and salted password hashes are stored in the backend SQLite database. On subsequent visits choose **Sign in**. Existing token-owned records remain stored separately. To try the demo, choose **New project**, enter a title, select **Use synthetic sample**, then create and analyze the project.

## Run all three modules with Gemini

1. In a third terminal, open `ai_engine/` and copy `.env.example` to `.env` on first setup. In that private file, set `GEMINI_API_KEY` and the `GEMINI_MODEL` available to your account. Start the service from that directory:

   ```powershell
   ..\.venv\Scripts\python.exe -m uvicorn app.main:app --env-file .env --port 8001
   ```

2. In `backend/`, copy `.env.example` to `.env` on first setup. Set `AI_MODE=http` and `AI_ENDPOINT=http://127.0.0.1:8001/analyze`. If using an `AI_TOKEN`, set the same value in both services' private environments. Restart the backend. [Backend health](http://127.0.0.1:8000/health) should report `ai_mode: http`.
3. Create a fresh project in the frontend and analyze it. HTTP mode sends the original request to Gemini. Projects support one initial analysis each. Users sign in with their local account.

## Setup on another machine

From the root, create a Python 3.12 environment and install both dependency manifests. Use Node and pnpm for the locked frontend dependencies.

```powershell
py -3.12 -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r backend/requirements.txt -r ai_engine/requirements.txt
cd frontend
pnpm install --frozen-lockfile
```

## Verification

Run each command from the indicated directory. The two Python services each use a package named `app` and run in separate processes.

| Directory | Command | Coverage |
|---|---|---|
| `backend/` | `..\.venv\Scripts\python.exe -m pytest -q` | Storage, revisions, HTTP adapter and v0.1 contracts |
| `ai_engine/` | `..\.venv\Scripts\python.exe -m unittest discover -s tests -q` | Provider handling and analysis validation |
| `frontend/` | `pnpm test` and `pnpm build` | Client contracts and production build |
| `frontend/` | `pnpm run test:ui` | Browser workflows using isolated backend fixtures |
| `frontend/` | `pnpm exec playwright test -c playwright.integration.config.js` | Real frontend, backend and AI service with a synthetic Gemini response |

On a fresh machine, install the browser once with `pnpm exec playwright install chromium --only-shell` from `frontend/`. The combined test runs on isolated local ports and an in-memory database. It verifies analysis, human approval, readiness moving from 40% to 45%, and an invalid provider response reaching the client as HTTP 502 without advancing the revision. Live Gemini generation requires a configured provider account and has not been verified in this assembly.
