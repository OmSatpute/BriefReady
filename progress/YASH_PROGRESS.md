# Yash — Backend Engineering progress

Status: fresh implementation of the published v0.1 backend completed and independently tested on 10 December 2026. Yash confirmed the build window and requested implementation from scratch.

## Current task
- Assigned phase covers the backend foundation, core workflow, Interactive Clarification Engine and independent reliability checks.
- Added FastAPI routes, Pydantic schemas, configuration, SQLAlchemy project and snapshot storage, HTTP adapter, domain rules, setup files and tests under `backend/`.
- The generated OpenAPI and AI analysis schema match the published JSON. All 20 baseline SHA-256 checks matched. No contract changes were proposed.
- Environment prepared with CPython 3.12.16 and the dependencies in `backend/requirements.txt`. The local environment file contains demo defaults.
- Codex wrote the implementation, tests and handover at Yash's direction. The team's contract documents and labelled synthetic examples supplied the interfaces and test expectations. No backend starter code was used.

## Completed work
- 2026-12-10 — Implemented all 24 documented API operations. Verified the synthetic project's full response shapes, two confirmed deliverables, and readiness of 40.0 after analysis, 40.0 while pending and 45.0 after approval. Verified explicit risk review, baseline, scope comparison, versions, export and deletion.
- 2026-12-10 — Verified stale and concurrent writes, rollback after interrupted snapshot insertion, workspace isolation, multiple related questions, evidence review, missing categories and malformed/unavailable analysis. Started Uvicorn against a local synthetic HTTP service and exercised Swagger availability and the authenticated adapter.
- 2026-12-10 — Final Pytest run: 16 passed, one Starlette test-client deprecation warning. No commit recorded. This kit had no Git repository and no author identity configured.

## Handover
 
### Checklist audit, 10 December 2026

The numbers follow the 11 rows in Yash's implementation checklist. A check below records the independently verified backend work. The original brief keeps a row open when it also requires team review or integration.

- [x] 1. Foundation. Python 3.12, FastAPI, SQLite, SQLAlchemy, Swagger and health were exercised locally. CORS accepted both documented frontend origins and rejected an unlisted origin. SQLite is the selected database.
- [x] 2. Project API and schemas. All 24 operations and both generated schemas matched v0.1. The three local member archives each contained all 20 baseline files with matching hashes. Receipt or use on teammates' systems still needs confirmation.
- [x] 3. AI adapter. A local synthetic HTTP service exercised the authenticated adapter. Tests cover references, invalid or absent evidence, qualifications, flagged contradictions and a valid quote attached to an unrelated statement. Om's live service and semantic evaluation remain pending.
- [x] 4. Brief and checklist. Verified confirmed deliverables, unresolved values, title and notes edits, and distinct provenance. Per-item edits need an agreed interface with Sahil.
- [x] 5. Readiness. Verified the fixed category weights, counts, unresolved blockers and the fixture scores of 40.0, 40.0 and 45.0. Category applicability and frontend display require Om and Sahil.
- [x] 6. Clarifications. Verified draft, rejection of placeholders, withdrawal, explicit approval, multiple questions, provenance and atomic persistence. The backend cannot certify that an answer came from the client. Semantic reassessment requires Om.
- [x] 7. Risks and impact map. Verified inferred dependency data, linked identifiers, blocker persistence and explicit risk resolution.
- [x] 8. Scope and versions. Verified approved baseline, exact normalized comparison, immutable snapshots and stale-write protection. Semantic comparison and its UI remain team work.
- [x] 9. History and export. Verified project listing, historical reads, Markdown attachment and deletion of project and snapshots. Local browser drafts and PDF are Sahil's work.
- [x] 10. Access and failures. Verified workspace isolation, validation errors, unavailable/malformed AI, concurrency and rollback. Prototype limits and deployment prerequisites are documented.
- [x] 11. Local verification and handover. Pytest passed 21 cases with one test-client deprecation warning. Postman's Newman runner passed 5 assertions across 4 live local requests, including Swagger, creation, analysis and deletion. Full three-module testing, actual deployment and a commit under Yash's own Git identity remain open.

During this audit Codex added two validation fixes and regression coverage. Confirmed AI statements now require directly supported wording or the published contact-form paraphrase. Other paraphrases go to clarification. Draft and approval validation reject common unresolved placeholders. Stored historical revisions were preserved.

### Run details
- Source and setup: `backend/` and `backend/README.md`. Run from `backend/` with `..\.venv\Scripts\python.exe -m uvicorn app.main:app --reload`.
- Configuration: `DATABASE_URL`, `CORS_ORIGINS`, `AI_MODE`, `AI_ENDPOINT`, `AI_TOKEN`, `AI_TIMEOUT_SECONDS`.
- Tests: `..\.venv\Scripts\python.exe -m pytest -q` from `backend/`. Baseline: backend starter v0.1 wire contract.
- Pending team integration: live requests through Om's service and Sahil's frontend, varied semantic accuracy evaluation, and deployment. Applicability scoring, semantic reassessment/comparison and fuller editing await coordinated contracts.


## Full website QA audit — 11 December 2026

Overall result: the local core workflow runs, but the project has open functional defects and incomplete planned features. Passing navigation and persistence checks do not establish semantic correctness.

### Test environment and evidence

- Tested the running frontend on localhost:5173, backend on port 8000 in HTTP mode, and AI service on port 8001.
- Configured provider model was gemini-2.5-flash-lite. One real sample analysis succeeded. Two additional live scenarios returned HTTP 503. A direct provider diagnostic subsequently succeeded, so the intermittent cause remains unconfirmed.
- Backend regression suite passed 22 tests. AI-service unit suite passed 13 tests. Frontend contract suite passed 10 tests. Isolated three-service integration passed 2 tests.
- Browser regression suite passed 5 of 6 tests. Its remaining assertion expects the session credential to be absent from sessionStorage, which conflicts with the implemented refresh persistence. Draft recovery and mobile navigation assertions before it passed.
- The production frontend build passed. An additional 45 live workflow/layout checks passed, including seven views at widths 360, 768 and 1440, clipboard copying, Markdown download, session refresh, logout, draft recovery and theme persistence.
- PDF generation produced a nonempty file through Chromium print rendering. Native print-dialog operation, final PDF pagination, full screen-reader use, contrast certification and cross-browser behavior remain unverified.
- Raw local evidence is in frontend/test-results/live-qa.json. Test output directories may be replaced by later test runs.

### Reproduced defects

| ID | Priority | Finding and reproduction | Expected behavior | Area |
|---|---|---|---|---|
| QA-01 | High | Analyze the supplied five-page website/contact-form sample through live Gemini. The provider paraphrased both deliverables. Backend returned four unclear items, five missing items, score 25 and an empty confirmed checklist. Both explicit deliverables were downgraded with source-review warnings. | Supported wording should survive validation while invented statements remain blocked. | backend/app/services/domain.py supported_wording and AI prompt/output agreement |
| QA-02 | High | Draft “Maybe we can decide later” against the open Design Style question, then approve it. Both calls returned 200 and Design Style became confirmed. | An unresolved or vague response should keep the requirement unresolved even after source attestation. | backend/app/services/domain.py validate_answer and approve |
| QA-03 | Medium | POST /api/v1/auth/register with an invalid email and password shorter than eight characters. The 422 JSON contains the supplied password in its validation input field. | Authentication errors should omit password input values. | FastAPI request validation response |
| QA-04 | Medium | Contradictory-scope and mobile-app/prompt-injection live analyses each returned 503. The website displayed a recoverable analysis error. | Reliable provider responses or appropriately bounded recovery with useful service diagnostics. | Live provider/service path; exact intermittent cause unconfirmed |
| QA-05 | Low | Run the browser regression suite. The mobile draft-recovery test fails its assertion that sessionStorage excludes the session token. | Update the test to verify the approved tab-session persistence and its removal on logout. | frontend/tests/browser/workflow.spec.js |

QA-01 is a false-negative validation problem. QA-02 demonstrates a false confirmation. QA-03 was reproduced using synthetic credentials. Product code was not changed during this audit.

### Coverage of the agreed 33 features

Working means verified behavior within the current implementation. Partial means only part of the planned capability is present. Unverified means the audit could not establish the relevant behavior.

| # | Feature | Result | Evidence or remaining work |
|---|---|---|---|
| 1 | Smart request input | Working | Browser sample entry, project creation and persisted original input |
| 2 | AI requirement extraction | Partial | Live response succeeded; QA-01 affects usable results and QA-04 affects availability |
| 3 | Requirement classification | Partial | Wire statuses work; QA-01 over-downgrades explicit deliverables |
| 4 | Original request viewer | Working | Source visible in the analysis view |
| 5 | Evidence highlighting | Working | Live evidence highlight rendered; Unicode offset contract tests passed |
| 6 | Evidence verification / hallucination prevention | Partial | Exact quotation and reference tests pass; semantic safeguards have QA-01 and QA-02 limitations |
| 7 | Ambiguity detection | Partial | Modern and ASAP remained unclear in the sample; varied live quality unverified |
| 8 | Missing requirements | Working locally | Backend supplied absent standard categories; varied provider completeness unverified |
| 9 | Structured brief | Partial | Derivation works, but QA-01 can empty confirmed scope and QA-02 can admit a vague statement |
| 10 | Deliverables checklist | Partial | Confirmed-only derivation passes fixtures; live checklist affected by QA-01; editable/checkable items unfinished |
| 11 | Prioritized questions | Partial | Questions display with priorities; fallback questions work; question editing unfinished |
| 12 | Editable brief | Partial | Title and notes save correctly; per-item requirement/brief editing unfinished |
| 13 | Copy/share | Working locally | Clipboard copy verified; sharing is manual copy/export |
| 14 | Readiness score | Partial | Deterministic calculations and approval updates pass; QA-01/02 affect input quality; applicability refinement unfinished |
| 15 | Conflict and scope risks | Partial / live unverified | Review flow passes fixtures; live contradiction scenario failed with 503 |
| 16 | Clarification engine | Partial | Draft, approval, withdrawal, provenance and atomic saves work; QA-02 and semantic reassessment remain |
| 17 | Decision impact map | Working baseline | Four live graph nodes rendered; inferred relationships served; semantic reassessment after answers unfinished |
| 18 | Project-type-aware intelligence | Partial | Project-type field exists; mobile live scenario failed; readiness uses fixed weights |
| 19 | Scope creep detection | Partial | Baseline and exact normalized additions/removals work; semantic comparison unfinished |
| 20 | Version history/comparison | Working baseline | Immutable snapshots, version counts and browser comparison passed |
| 21 | Source tracking | Working baseline | Original evidence and approved-answer provenance are retained |
| 22 | Dashboard | Working locally | Project list, review navigation and live project display passed |
| 23 | PDF and Markdown export | Partial verification | Markdown API/download passed; print PDF generated; print-dialog and PDF visual review unverified |
| 24 | Auto-save and recovery | Working current scope | Submitted state persists; opt-in tab drafts survive refresh; browser regression has QA-05 |
| 25 | Project history | Working | List/history and delete checks passed; regression checks snapshot deletion |
| 26 | Sample requests | Working current scope | One labelled synthetic example available |
| 27 | Input validation | Partial | Limits and references tested; QA-02 and password-input response QA-03 remain |
| 28 | Errors and retry | Partial | 401/404/409/422/502/503 client mapping tested; explicit retry exists; live availability remains QA-04 |
| 29 | Loading/progress | Working baseline | Requests show busy state and update after responses |
| 30 | Privacy/security | Partial | Account isolation, salted hashes, logout and session expiry logic exist; QA-03, production login throttling, recovery, email verification and deployment protections remain |
| 31 | Responsive layout | Working tested widths | Seven views fit 360, 768 and 1440 pixels without horizontal overflow |
| 32 | Accessibility | Partial verification | Labels and keyboard paths exercised; full accessibility audit remains |
| 33 | Dark/light mode | Working | Theme toggles and survives refresh |

### Account behavior and retained demo data

- Signup, login, duplicate-account checks and workspace isolation passed regression tests.
- Refresh restores the session in the same tab. Explicit logout remains effective after refresh.
- Login state in a new browser/tab and cross-device behavior are not guaranteed by sessionStorage. Forgotten-password recovery and email verification remain unfinished.
- Demo account: qa-1796984976650@example.test
- Demo-only password: BriefReady-QA-2026!
- Retained project: QA demo — reviewed, ID ead8ec85-1090-4b74-bc71-b827f7bc096f.
- The demo project includes the intentionally vague approved Design Style answer from QA-02 and is unsuitable as a trusted requirements example.
- Two additional QA projects retain the failed contradiction and mobile/prompt-injection analyses for review. The disposable deletion-check project was removed.
- Public deployment and real user feedback remain pending. No final release sign-off is warranted until the high-priority semantic defects are addressed.

## QA defect remediation — 11 December 2026

- QA-01 addressed by aligning the extraction prompt with backend evidence validation. Confirmed statements use source wording. The live sample now returns two confirmed deliverables, 40.0 readiness and no validation warnings. The backend still rejects unsupported statements rather than accepting arbitrary paraphrases.
- QA-02 addressed by rejecting tentative and deferred-decision phrases during drafting and approval, including pending answers created before the fix. Regression cases cover the reported sentence and related phrases.
- QA-03 addressed with sanitized 422 validation responses containing only field location, type and message. Supplied passwords and request text are excluded.
- QA-04 mitigated with at most three provider attempts and exponential backoff within the configured timeout. Transient HTTP 429/500/502/503/504 and transport failures are retried. Invalid analysis remains an explicit 502. Persistent external outages can still require retry.
- QA-05 addressed by asserting the intended sessionStorage persistence. Also narrowed an ambiguous scope-comparison selector to the result list item.
- Verification: 28 backend tests, 15 AI-service tests, 10 frontend contract tests, 6 browser workflow tests and 2 combined integration tests passed, totaling 61. Production build passed. One existing Starlette test-client deprecation warning remains.
- Live sample and mobile/prompt-injection analyses succeeded. The injected budget remained missing. Contradiction analysis initially produced a rejected response, then succeeded through the backend on explicit retry and included a contradiction risk.
- Retained QA projects titled QA fixed sample, QA fixed mobile and QA fixed contradiction demonstrate the new results in the existing QA account. Historical QA projects and snapshots retain their original test data.
- Changes apply to new analyses and future clarification actions. Existing approved statements are not silently rewritten.
- The unfinished planned capabilities listed in the preceding audit remain separate work, including per-item editing, semantic scope comparison, semantic clarification reassessment, category applicability, account recovery/email verification and deployment.
