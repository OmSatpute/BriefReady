# Sahil’s frontend integration handoff

Historical member handover. The combined project now uses email and password accounts. See the [current setup](README.md) and [account API](docs/api-guide.md) for authentication.

BriefReady uses three services. Sahil’s React app runs on port **5173** and calls Yash’s FastAPI backend on **8000**. Yash’s backend calls Om’s analysis service on **8001**. The browser only needs the backend URL and the user’s private workspace token. Yash owns persistence, IDs, revisions, readiness calculations and approval rules. Om supplies structured analysis. Sahil’s UI displays the returned project and submits user actions.

## What to bring into the combined repository

Place Sahil’s entire `frontend/` source directory at the combined repository root alongside `backend/`, `ai_engine/` and the shared `docs/`. Preserve the package manifest, pnpm lockfile, build configuration, tests and `.env.example`. Leave generated `node_modules/`, `dist/`, `test-results/` and private environment files on the development machine.

**The directory relationship matters.** The development preview and tests load the shared examples from `../docs/fixtures/` relative to the frontend package. Use the team’s agreed copy of `docs/`. Compare [the baseline checksums](docs/CONTRACT_BASELINE.json) and [contract change log](docs/CONTRACT_CHANGES.md) before reconciling differences between kits.

## Where to look

Paths in this table are relative to `frontend/`. For a connection or revision issue, start with the first two rows. For a screen-specific issue, go directly to its view.

| File | Responsibility |
| --- | --- |
| `src/lib/api.js` | HTTP client, public versus bearer-authenticated requests, URL construction, HTTP errors, Markdown text and 204 responses. |
| `src/main.jsx` | React entry point, connection form, token session, hash navigation and central project state. The `Project` component owns revision-aware writes and conflict recovery. |
| `src/views/Projects.jsx` | Project index, title search, create form, sample request, reopen and delete. |
| `src/views/Analysis.jsx` | Requirement rows, evidence panel, risk summary and readiness screen. |
| `src/views/Review.jsx` | Risk resolution and clarification forms, including pending answers, explicit approval and withdrawal. |
| `src/views/Impact.jsx` | React Flow graph, relationship selection and impact summary from the project’s `impact_map`. |
| `src/views/Brief.jsx` | Confirmed brief, unresolved decisions, checklist, editable title and user notes, copy, Markdown download and print/PDF. |
| `src/views/History.jsx` | Baseline approval, scope checks, historical snapshot selection and comparison. |
| `src/lib/model.js` | Evidence-span validation, display formatting, brief copy text and snapshot differences. |
| `src/lib/drafts.jsx` | In-memory drafts and optional tab recovery, scoped to the backend and workspace. The token itself stays in memory. |
| `src/components/common.jsx`, `src/components/ui/button.jsx`, `src/styles.css` | Shared reads and retry states, controls, typography, layout, themes and print styles. |
| `src/Preview.jsx`, `vite.config.js` | Development-only fixture viewer and its Vite loader. Open `/?preview#projects` to review screens without either service. |
| `tests/contract.test.js`, `tests/browser/workflow.spec.js`, `playwright.config.js` | Contract checks and Chromium workflows. Browser tests intercept API requests and use their own Vite server on port 4173. |

## How a request moves through the stack

1. **Connect.** Set `VITE_API_BASE_URL` in `frontend/.env.local` if the backend differs from `http://127.0.0.1:8000/api/v1`. Include `/api/v1`. The public health check goes to `/health` at the backend origin. Allow the actual frontend origin in backend CORS. Enter the private 32–128 character workspace token in the UI. Vite variables are public bundle configuration.
2. **Create and analyze.** The UI sends `POST /projects` with `{title, request}`, then `POST /projects/{pid}/analyze` with the returned revision. In live analysis mode, Yash calls Om’s `POST /analyze` with `{"request":"<original text>"}`. Om returns the Analysis object directly. Yash validates it, maps IDs and returns the full project to the browser.
3. **Review and update.** The UI reads `GET /projects/{pid}`. Revisioned writes send the latest `expected_revision` and use the full returned project as the new state. On HTTP 409, the UI reloads the project and requires human review before retry. The project list returns summaries, versions return metadata or a snapshot, scope checks return a comparison, export returns Markdown text, and deletion returns HTTP 204.
4. **Preserve meaning.** Readiness comes from `project.readiness` and can be null before analysis. Evidence spans use Unicode code points with an exclusive end. Approved clarification evidence points to its answer record. Pending answers, user notes and inferred graph relationships each have distinct labels. The v0.1 brief editor persists title and notes only.

For exact route names, bodies and statuses, use the [API guide](docs/api-guide.md) and [OpenAPI contract](docs/openapi.json). For the internal backend-to-AI boundary, use the [AI response schema](docs/ai-analysis.schema.json).

## Verify the handoff

From `frontend/`, using Node 22.12+ or 24 and pnpm 11:

```powershell
pnpm install --frozen-lockfile
pnpm test
pnpm exec playwright install chromium --only-shell
pnpm test:ui
pnpm build
pnpm dev
```

The recorded frontend checks passed with synthetic fixtures. **Live three-service integration remains to be verified.** Start the teammates’ services using their own setup instructions. Open the regular frontend URL without the preview query, enter a test workspace token and run these two checks:

- **Backend demo mode.** Create and analyze the supplied sample. Expect 40% readiness and two deliverables. Record the sample deadline answer and check that readiness stays at 40%. Approve it and check for 45%, approved-answer provenance and a still-visible critical blocker. Resolve the risk, approve a baseline, reopen the project and download Markdown. The [fixture sequence](docs/fixtures/README.md) gives the expected states.
- **Live AI mode.** Configure Yash’s backend to reach Om’s HTTP service and analyze a fresh synthetic request. Verify the backend reports `analysis_mode: "http"`, the displayed quotations match the pasted source, and the saved project reopens under the same workspace token. This exercises the service boundary bypassed by both the offline preview and backend demo mode.

For setup details see the [frontend README](frontend/README.md). For actual test results, known limitations and contribution history see [Sahil’s progress log](progress/SAHIL_PROGRESS.md).
