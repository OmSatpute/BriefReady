# API guide

## Local accounts in the combined project

The frontend sends JSON to `POST /api/v1/auth/register` (201) or `POST /api/v1/auth/login` (200) with `email` and `password` (8–256 characters). Email lookup ignores case. Duplicate registration returns 409 and incorrect credentials return 401.

Both operations return `{access_token, account_id}`. Use the access token in the bearer header on project routes. The browser keeps the session in tab session storage, restoring it on refresh. Signing out removes it and revokes it on the server. Sessions expire after 12 hours. `POST /api/v1/auth/logout` revokes the supplied session and returns 204. SQLite stores salted scrypt password hashes and session-token digests. Email verification and password recovery are outside this local implementation.

All project endpoints below use prefix `/api/v1/projects` and require an authenticated account session. `GET /health` and `GET /api/v1/sample` are public. Swagger provides all request schemas; project responses contain full project state (except list and specialised reads).

| Method | Relative path | Purpose |
|---|---|---|
| POST | `/` (no trailing slash) | Create a project with title and request |
| GET | `/` (no trailing slash) | List workspace projects |
| GET | `/{pid}` | Full project state |
| POST | `/{pid}/analyze` | Analyze original request once |
| GET | `/{pid}/requirements` | Requirement list |
| GET | `/{pid}/readiness` | Deterministic readiness breakdown |
| GET | `/{pid}/risks` | Risks and review state |
| GET | `/{pid}/impact-map` | Inferred dependency edges |
| GET | `/{pid}/clarifications` | Questions and recorded answers |
| POST | `/{pid}/clarifications` | Draft answer; no confirmation yet |
| POST | `/{pid}/clarifications/approve` | Human approval; update derived output |
| POST | `/{pid}/clarifications/{cid}/withdraw` | Withdraw a pending answer |
| POST | `/{pid}/risks/resolve` | Explicit risk resolution after review |
| GET | `/{pid}/brief` | Confirmed-only brief and unresolved fields |
| PATCH | `/{pid}/brief` | Edit title or user notes |
| GET | `/{pid}/checklist` | Confirmed deliverables |
| POST | `/{pid}/baseline` | Approve current confirmed scope as baseline |
| POST | `/{pid}/scope-check` | Compare proposed/current scope against baseline |
| GET | `/{pid}/versions` | Revision history metadata |
| GET | `/{pid}/versions/{revision}` | Historical project snapshot |
| GET | `/{pid}/export` | Markdown document |
| DELETE | `/{pid}` | Delete project and version snapshots |

## Errors
- 401: missing, expired, or invalid account session.
- 404: missing project or unauthorized workspace access (same response).
- 409: stale revision or repeated analysis.
- 422: invalid input or invalid state transition.
- 502: AI schema or reference integrity error.
- 503: AI unavailable, demo-only input, or adapter not configured.

Data contract: `requirements[].id` is assigned by backend. `status` is confirmed, unclear or missing. `evidence_span` may be null. `origin` is original_request, client_clarification or null. Risks and questions refer to requirement IDs. Never infer that an unanswered question is resolved solely from a high score. `readiness.critical_blockers` lists unresolved critical risk IDs. `analysis_mode` is demo or http, or null before analysis. Only confirmed requirements with `deliverable=true` appear in the checklist. `brief.user_notes` is not a client confirmation. Use returned `revision` in all update bodies. 
