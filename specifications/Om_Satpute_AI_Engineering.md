# Om Satpute — AI Engineering

**Team Goblin Coders | BriefReady Intelligence | Codex implementation brief**

## Your assigned subsystem

You own AI model integration, structured prompt design, natural-language requirement extraction, classification, evidence semantics, ambiguity/missing information analysis, prioritised questions, project-type intelligence and decision-impact analysis. Your named innovation is **Requirement Conflict and Scope Risk Detection** (including critical project blockers). Yash owns persistence, authoritative validation, scoring and approved state transitions; Sahil owns visual presentation. Do not implement a competing database or frontend.

### Implementation checklist

- [ ] Inspect Yash's shared `docs/ai-analysis.schema.json` and sample response before coding. Implement separate analysis service with the existing `POST /analyze` contract and provider credentials in server environment. Choose Gemini or OpenAI based on available access, quality, latency and cost; optional spaCy only where useful. No provider calls from the browser.
- [ ] Design structured instructions treating pasted text as untrusted project data, not model instructions. Return strict JSON with agreed field names and enum values, no extra fields. Handle malformed responses, provider errors and timeouts explicitly; no invented fallback facts.
- [ ] Identify probable project type; adapt relevant requirements for websites, e-commerce, mobile apps, software and UI/UX. Extract atomic objectives, scope, features, deliverables, design, timeline, budget, responsibilities, acceptance and technical constraints. Mark `deliverable` only where applicable.
- [ ] Classify confirmed only when explicitly supported; unclear for vague/tentative/conflicting requirements; missing for important absent decisions. Preserve negations, conditional statements and quoted wording. Use exact source substrings for confirmed/unclear; null for missing. Verify interpretation, not just string presence. Yash performs final enforcement.
- [ ] Identify vague terms (`modern`, `simple`, `ASAP`, etc.) with specific explanation and what must be clarified. Represent ambiguity through requirement statement/status and questions under current schema, rather than adding undocumented properties.
- [ ] Build conflict/risk detection: contradictions, scope/budget/timeline/technical concerns, critical blocker detection, severity critical/high/medium/low and clear consequences. Distinguish direct contradictions from conditional risks or unknown feasibility. Reference valid requirement IDs. Do not declare an aggressive deadline impossible without evidence or estimate unsupported costs.
- [ ] Generate short, prioritised, non-repetitive client questions that address actual gaps and blockers; each references one requirement. Avoid questions already answered in the request. Coordinate multiple necessary questions per requirement with Yash.
- [ ] Decision Impact Mapping: infer affected implementation areas and explain why an unresolved decision matters. Return dependencies with requirement ID, affected area and explanation. These are suggestions, not client-confirmed facts. Sahil uses React Flow; Yash remaps and serves references.
- [ ] Coordinate with Yash on project-type applicability for scoring (do not calculate authoritative readiness), post-clarification risk/dependency reassessment, and AI-assisted semantic scope change analysis. Current wire contract is initial analysis only; agree any needed interface extension before implementation. AI proposes findings; backend/human approves changes.
- [ ] Evaluate arbitrary real/synthetic inputs: precise/vague/missing/contradictory/negated requirements, different project types, malicious instructions in input, fabricated quote, invalid JSON/IDs, duplicate/redundant questions and provider failure. Record actual accuracy/failures, not invented metrics. Compare against conventional AI-only baseline if feasible as previously planned.
- [ ] Document model/provider, prompts, structured schema, validation strategy, test results, known limitations, data handling and significant AI assistance.

### Service boundary and integration handover

- Run AI service separately from Yash's FastAPI application (example `127.0.0.1:8001/analyze`). Backend sends only `{request: original_text}` and optionally its configured bearer token. Return `Analysis` JSON exactly; no project UUID assignment or database mutations. Use TLS for remote endpoint.
- Share endpoint/config requirements, schema-compatible sample responses, error behaviour and evidence for actual live-provider testing with Yash. Share field meaning/status/risk/dependency examples with Sahil through backend contract; frontend does not call AI service directly.
- Keep API keys private and avoid logging confidential requests. Disclose external processing and no training on confidential client data is planned.

### Acceptance criteria and deliverables

- Arbitrary valid requests yield schema-valid JSON with unique IDs, exact quotes and resolvable risk/question/dependency references; no unsupported claims classified as confirmed in evaluated cases.
- Missing budget stays missing, `ASAP` remains unclear, contradictory page counts are flagged, negated features are not treated as requested. Risks explain consequences and distinguish inference from certainty.
- Service fails explicitly when model cannot return valid results; demo fixtures remain labelled.
- Deliver AI engine/service, structured prompts, requirement analysis modules, evidence checks, conflict/blocker logic, question generation, impact logic, project-type analysis and actual evaluation results. Round 1 plan AI feasibility and research; Round 2 working extraction and risk engine; Round 3 improve accuracy and document limitations.

---

# Shared project specification — identical in all three files

## 1. Instructions for Codex

- This is the agreed implementation brief for **BriefReady Intelligence**, Team **Goblin Coders**. Read the member-specific section and this shared specification before changing code.
- Implement only the agreed scope and the assigned member's subsystem. Do not add unrelated features, services, pages, integrations or technologies. Do not silently change the API, status names, JSON fields or scoring rules.
- Inspect the existing repository before coding; reuse permitted existing work rather than overwrite teammates' changes. The backend starter is a reference implementation, not proof of completed team work. If the team chooses a fresh implementation under event rules, use the agreed interface as the planning reference.
- Keep the AI, backend and frontend independently testable. Do not implement a second backend in React, a second scoring engine in the AI service, or an AI provider call in the browser.
- Interface changes needed for planned but unfinished features must be agreed by all three members, documented in the shared schema/API guide, and reflected in the frontend and tests. Do not invent endpoint names in one subsystem and assume another supports them.
- Keep actual results, limitations and AI assistance truthful. Do not mark incomplete work as complete, fake API results or fabricate user research or contribution history. The official build window must be confirmed before implementation for judging; disclose significant AI assistance, reused code, templates and external services. Only permitted in-window development counts. Use individual accounts and meaningful commits reflecting actual contributions.

## 2. Project overview

**Product:** BriefReady Intelligence — AI-powered project scope intelligence and requirement verification platform. **Team:** Goblin Coders (3 members). **Target users:** freelancers, independent developers, small software teams, digital agencies, clients/business owners and project managers/business analysts. **Goal:** prevent misunderstandings, unclear scope and avoidable rework by converting one pasted, informal project request into a structured, editable, evidence-backed project brief. No email, chat or project-management integration is required for the core product.

The output distinguishes Confirmed, Unclear and Missing requirements; cites exact original wording for confirmed/unclear items; flags ambiguity and missing decisions; produces a confirmed-only brief and checklist; marks unresolved information as **To be confirmed**; and generates short, prioritised, editable, copyable client questions. Never silently invent facts. The three named innovations are **Dynamic Project Readiness Score**, **Requirement Conflict and Scope Risk Detection**, and **Interactive Clarification Engine**. Decision Impact Mapping is an additional agreed advanced feature, not a fourth named judging improvement.

| Team member | Role | Named innovation ownership |
|---|---|---|
| Yash Khavle | Backend engineering, architecture, integration | Interactive Clarification Engine |
| Om Satpute | AI engineering, requirement intelligence | Requirement Conflict and Scope Risk Detection |
| Sahil Joshi | Frontend engineering, UI/UX | Dynamic Project Readiness Score (visualisation and experience; backend computes the authoritative score) |

## 3. Complete workflow

1. User pastes one client request; frontend submits title and request to backend. Preserve original text unchanged.
2. Backend validates and stores the project. AI detects project type and extracts atomic requirements, categories, statuses, source quotations and deliverable flags.
3. AI flags vague expressions, missing requirements, contradictions, risks and blockers; generates prioritised questions and inferred decision-impact relationships.
4. Backend validates AI JSON, verifies evidence substrings and references, assigns persistent IDs, and flags unsupported items or conflicting confirmed statements for review. Missing fields must not inflate readiness.
5. Backend computes deterministic readiness and generates confirmed-only brief/checklist, unresolved fields and impact-map data. Frontend displays original request, evidence-linked requirements and review warnings; users inspect risks and blockers separately.
6. User reviews prioritised questions and copies them to send to the client outside BriefReady. User records received answers in clarification workspace. A draft answer is not confirmation.
7. User explicitly attests that a specific answer is client-confirmed. Backend updates requirement state and provenance, questions, brief, checklist, readiness and revision atomically. Related risks/graph suggestions need reassessment; unresolved blockers are not automatically cleared.
8. User reviews/edits brief, deliverables and questions. Manual edits must remain distinguishable from client-confirmed facts. User can approve an agreed scope baseline, compare new requirements against it and inspect version changes.
9. User copies results, exports Markdown/PDF, and revisits saved projects/drafts. Privacy controls allow project deletion. No external communication service is needed.

```mermaid
flowchart TD
  A[Paste client request - Sahil] --> B[Validate and store - Yash]
  B --> C[AI analysis - Om]
  C --> D[Schema and evidence validation - Yash]
  D --> E[Derive brief, checklist, readiness - Yash]
  E --> F[Review evidence, risks, map - Sahil]
  F --> G{Clarification needed?}
  G -->|Yes| H[Copy questions and record client answer - Sahil]
  H --> I[Human approval and state update - Yash]
  I --> E
  G -->|Review complete| J[Edit, compare scope, export - Sahil + Yash]
```

## 4. Agreed feature registry (33 unique main features)

Every feature below is in the agreed project scope. The registry is shared context, not an instruction for each member to implement all 33. The lead/support assignments clarify implementation boundaries without changing the agreed three roles. Prioritise the core workflow and three innovations; advanced/supporting scope is time-dependent.

| # | Category | Agreed feature | Lead | Integration boundary |
|---:|---|---|---|---|
| 1 | Core | Smart Project Request Input | Sahil | Yash validates and stores original input. |
| 2 | Core | AI-Powered Requirement Extraction | Om | Yash integrates validated output; Sahil renders it. |
| 3 | Core | Requirement Classification | Om | Yash enforces status rules; Sahil displays labels. |
| 4 | Core | Original Request Viewer | Sahil | Yash preserves and returns original text. |
| 5 | Core | Evidence Highlighting and Traceability | Sahil | Om supplies exact quotations; Yash validates and provides offsets. |
| 6 | Core | Evidence Verification and AI Hallucination Prevention | Om | Yash enforces exact evidence and schema checks; Sahil exposes review warnings. |
| 7 | Core | Ambiguity Detection | Om | Yash preserves uncertainty; Sahil shows explanations. |
| 8 | Core | Missing Requirement Detection | Om | Yash adds missing standard categories when absent. |
| 9 | Core | Structured Project Brief Generator | Yash | Sahil presents and edits it; Om supplies extracted requirements. |
| 10 | Core | Automated Deliverables Checklist | Yash | Om identifies deliverables; Sahil provides editing/review UI. |
| 11 | Core | Prioritised Client Clarification Questions | Om | Yash validates, sorts and tracks questions; Sahil displays and copies them. |
| 12 | Core | Editable Project Brief | Sahil | Yash persists changes without treating edits as client confirmation. |
| 13 | Core | Copy and Share Functionality | Sahil | Copy brief, checklist and questions; no messaging integrations. |
| 14 | Innovation | Dynamic Project Readiness Score | Sahil | Sahil owns innovation and visualisation; Yash owns deterministic calculation and API; Om supplies statuses. |
| 15 | Innovation | Requirement Conflict and Scope Risk Detection | Om | Contradictions, budget/timeline/technical/scope risks, severity, critical blockers, consequences; Yash tracks review state; Sahil presents results. |
| 16 | Innovation | Interactive Clarification Engine | Yash | Answer validation, human approval, status/brief/checklist/score updates, blocker reassessment; Sahil builds UI; Om assists analytical reassessment. |
| 17 | Advanced | Decision Impact Mapping | Om + Sahil | Om infers affected areas and explains dependencies; Sahil owns interactive graph; Yash validates references and serves graph data. |
| 18 | Advanced | Project-Type-Aware Intelligence | Om | Adapt analysis to website, mobile app, e-commerce, UI/UX and software projects; Yash handles relevant scoring categories. |
| 19 | Advanced | Scope Creep Detection | Yash | Compare against approved scope; Om assists semantic analysis; Sahil presents changes for review. |
| 20 | Advanced | Brief Version History and Comparison | Yash | Persist immutable revisions; Sahil provides history/comparison interface. |
| 21 | Advanced | Requirement Source Tracking | Yash | Preserve original/client clarification/manual edit provenance; Om supplies evidence; Sahil shows origin. |
| 22 | Supporting | Professional Project Management and Analysis Dashboard | Sahil | Yash serves project lists and derived data. |
| 23 | Supporting | PDF and Markdown Export | Sahil | Yash provides Markdown endpoint; Sahil handles PDF/print and export controls. |
| 24 | Supporting | Auto-Save and Draft Recovery | Sahil | Yash owns persisted project state/revisions; Sahil handles local drafts and recovery. |
| 25 | Supporting | Project History | Yash + Sahil | Yash stores/lists/deletes; Sahil builds project list and management UI. |
| 26 | Supporting | Sample Project Requests | Sahil + Om | Use backend sample endpoint; label demo accurately; Om supplies valid analysis examples. |
| 27 | Supporting | Input Validation | Yash | Sahil checks forms; Om validates AI input/output. |
| 28 | Supporting | Error Handling and Retry Mechanism | Yash | Om handles provider failure; Sahil shows actionable errors and retry. |
| 29 | Supporting | Loading and Progress Indicators | Sahil | Use actual request state; do not fake analysis progress. |
| 30 | Supporting | Privacy and Security Controls | Yash | Om protects provider credentials/data; Sahil protects workspace token and offers deletion controls. |
| 31 | Supporting | Responsive Design | Sahil | Desktop, tablet, mobile. |
| 32 | Supporting | Accessibility | Sahil | Keyboard, focus, contrast, text labels and reduced motion. |
| 33 | Supporting | Dark and Light Mode | Sahil | Consistent theme across workspace. |

## 5. Architecture and technology stack

A modular monolith for application logic, with a separate AI service boundary:

```text
React frontend (Sahil, port 5173)
    | REST/JSON + private workspace bearer token
FastAPI application (Yash, port 8000)
    | SQLAlchemy -> SQLite local; PostgreSQL/Supabase optional
    | HTTP POST JSON (server-to-server)
AI analysis service (Om, example port 8001)
    | Gemini API or OpenAI API (choose available provider)
```

- Frontend: React, Vite, Tailwind CSS, shadcn/ui, Lucide, React Flow, Recharts, Figma, jsPDF/browser print and Markdown. Optional local storage for drafts/preferences/history as previously planned.
- Backend: Python, FastAPI, Pydantic, SQLAlchemy, Uvicorn, SQLite initially; PostgreSQL/Supabase if available; Alembic for schema migrations when needed. Backend is authoritative for state, calculations, IDs, approvals and security.
- AI: structured prompts/JSON, Gemini or OpenAI, optional spaCy and custom validation. Provider credentials server-side. AI returns suggestions, not database mutations or final authoritative scores.
- Shared: Git/GitHub, Postman, Pytest, Playwright; proposed Vercel frontend and Render backend deployment. Confirm access/configuration before deployment. No additional integration or model training on client data is planned.

## 6. Shared integration contract — existing backend starter v0.1

The provided `BriefReady_Backend_Starter.zip` contains `briefready-backend/docs/ai-analysis.schema.json`, `sample-ai-response.json`, `openapi.json`, `api-guide.md`, README, FastAPI code and tests. If permitted to use it, those files and live Swagger are the authoritative current wire contract. This brief describes both the current contract and the intended scope; do not confuse unfinished features with existing endpoints.

### 6.1 AI service → backend (Om → Yash)

`POST http://127.0.0.1:8001/analyze` (example local address). Body: `{"request":"<exact original client request>"}`. Backend `AI_MODE=http`, `AI_ENDPOINT=http://127.0.0.1:8001/analyze`, optional `AI_TOKEN` and `AI_TIMEOUT_SECONDS=35` are server environment settings. When a token is configured, the adapter sends `Authorization: Bearer <AI_TOKEN>`. Return JSON matching `docs/ai-analysis.schema.json`, not Markdown, not a prose explanation and not an envelope. The AI service is independent of project IDs and database storage. Use unique local IDs within one response; backend assigns persistent UUIDs and remaps references.

| Object | Existing fields / allowed values |
|---|---|
| Analysis | `project_type`, `requirements`, `risks`, `questions`, `dependencies` |
| Requirement | `id`, `title`, `statement`, `category`, `status`, `evidence` (string or null), `deliverable` (boolean, default false) |
| Category | `objectives`, `scope`, `functional`, `design`, `timeline`, `budget`, `responsibilities`, `acceptance`, `technical` |
| Status | `confirmed`, `unclear`, `missing` (lowercase on wire) |
| Risk | `id`, `requirement_ids` (nonempty list), `type`, `severity`, `description` |
| Risk type | `contradiction`, `timeline`, `budget`, `technical`, `scope`, `blocker`, `other` |
| Severity / priority | `critical`, `high`, `medium`, `low` |
| Question | `id`, `requirement_id`, `question`, `priority` |
| Dependency | `requirement_id`, `affected_area`, `explanation` |

Current schema rejects extra fields. IDs/title/affected area/project type are nonblank strings up to 250 characters; statements/questions/descriptions up to 4,000; evidence up to 4,000; each top-level array max 100; risk references max 30. Requirement list must be nonempty and IDs unique. Risk/question/dependency references must point to requirement IDs in that same result. Evidence for confirmed/unclear items must be exact substrings of original input; use null for missing. A valid quote alone does not prove the interpreted statement is semantically correct. Do not misinterpret negation or tentative language. Do not invent evidence. The backend adds fallback questions for unresolved requirements and missing standard categories where needed.

### 6.2 Backend → frontend (Yash → Sahil)

Public: `GET /health` reports status and AI mode; `GET /api/v1/sample` returns labelled synthetic sample request. Other routes require `Authorization: Bearer <private workspace token>` (random, 32–128 chars, no whitespace). Base URL `http://127.0.0.1:8000/api/v1`. Use exact CORS origins (`http://localhost:5173`, `http://127.0.0.1:5173` by default). Do not bundle API secrets or a shared workspace token. Workspace isolation is prototype access control, not complete production authentication.

All project routes use `/api/v1/projects` prefix:

| HTTP | Relative path | Request body / purpose |
|---|---|---|
| POST | (no suffix) | `{title, request}` → create, revision 0 |
| GET | (no suffix) | List workspace projects |
| GET | `/{pid}` | Full project state |
| POST | `/{pid}/analyze` | `{expected_revision}`; analyze once in starter |
| GET | `/{pid}/requirements` | Requirement list |
| GET | `/{pid}/readiness` | Score and category breakdown |
| GET | `/{pid}/risks` | Risks and review state |
| GET | `/{pid}/impact-map` | Inferred dependencies |
| GET | `/{pid}/clarifications` | `{questions, answers}` |
| POST | `/{pid}/clarifications` | `{expected_revision, question_id, answer}`; draft only |
| POST | `/{pid}/clarifications/approve` | `{expected_revision, clarification_id, client_confirmed:true}` |
| POST | `/{pid}/clarifications/{cid}/withdraw` | `{expected_revision}`; pending answer only |
| POST | `/{pid}/risks/resolve` | `{expected_revision, risk_id, resolution_note}`; linked requirements must be confirmed |
| GET | `/{pid}/brief` | Derived brief |
| PATCH | `/{pid}/brief` | `{expected_revision, title?, notes?}`; starter edits title/notes only |
| GET | `/{pid}/checklist` | Confirmed deliverables |
| POST | `/{pid}/baseline` | `{expected_revision}`; approve confirmed scope |
| POST | `/{pid}/scope-check` | `{proposed?: [string,...]}`; compare, no mutation |
| GET | `/{pid}/versions` | Revision metadata |
| GET | `/{pid}/versions/{revision}` | Historical snapshot |
| GET | `/{pid}/export` | Markdown text, attachment |
| DELETE | `/{pid}` | Delete project and snapshots, 204 |

Current full project response: `id`, `title`, `original_request`, `revision`, `created_at`, `updated_at`, `project_type`, `analysis_mode`, `requirements`, `questions`, `risks`, `dependencies`, `clarifications`, `notes`, `baseline`, `validation_warnings`, `readiness`, `brief`, `checklist`, `impact_map`. Full responses after mutations are the authoritative frontend state. List, specialised reads and export return their own shapes. Refer to OpenAPI/actual responses for precise fields.

- Backend requirement fields extend AI requirement with `origin` (`original_request`, `client_clarification` or null), `evidence_span` (`{start,end,offset_unit:"unicode_code_point"}` or null), `review_required`, and `source_clarification_ids` for approved clarification provenance where available. Convert offsets in JS via `Array.from(source)`, end exclusive. Use source answer records for clarification evidence, not original-text highlighting.
- Risks have `status` (`open`, `needs_review`, `resolved`) and `resolution_note`; questions have `status` (`open`, `resolved`); clarifications have `status` (`pending`, `approved`, `withdrawn`). Dependencies are inferred suggestions. `impact_map` includes `requirement_status`. Do not automatically treat inferred dependencies as confirmed commitments.
- `readiness` has `score` (number or null before analysis), `categories` (weight and completeness), `counts`, `critical_blockers` (risk IDs), `method`. Missing count keys mean zero.
- `brief` has `title`, `confirmed_requirements`, `unresolved` (each `value: "To be confirmed"`), `user_notes`, `notes_are_client_confirmed:false`. Checklist items are `{requirement_id,label}` for confirmed deliverables only. The starter does not persist item checkmarks or per-item edits yet.
- `baseline` is null or `{revision,scope,approved_at}`. `scope-check` returns baseline revision, added, removed, and comparison method. Existing comparison is normalized exact statement matching, not semantic scope detection.
- Every mutation except create/delete needs latest `expected_revision`; read-only scope-check has none. On 409 reload current state and retry only with user review where appropriate; no silent overwrite. 401 invalid token; 404 absent/inaccessible project; 422 invalid input or state; 502 invalid AI result; 503 unavailable AI/demo mismatch. Show useful recoverable errors; never replace failure with invented output.

### 6.3 Readiness score — shared definition

| Category | Weight |
|---|---:|
| objectives | 10 |
| scope | 20 |
| functional (includes technical in starter) | 20 |
| design | 10 |
| timeline | 10 |
| budget | 10 |
| responsibilities | 10 |
| acceptance | 10 |

Confirmed = 1, unclear = 0.5, missing = 0. Existing backend calculates each category's mean factor across its requirements (empty category = 0), multiplies by weight and sums, rounds to one decimal. Starter uses fixed weights. Agreed future refinement: exclude genuinely non-applicable categories and renormalise applicable weights, with project-type-aware evaluation; this is not yet implemented and must be coordinated by Yash and Om. Sahil renders the backend's score, category breakdown and critical blockers, not a separate formula. This is a completeness heuristic, not a probability of project success or proof of feasibility.

## 7. Current starter status vs planned work

The starter has SQLite persistence and immutable revision snapshots, validated AI HTTP adapter, one explicitly synthetic demo, evidence/reference checks, fixed-weight scoring, confirmed-only derived brief/checklist, human-approved clarification transitions, explicit risk review, basic scope baseline comparison, Markdown export and workspace isolation. Its supplied test record reported 11 passed tests using demo/fake AI, not live-model accuracy or production readiness. Inspect and rerun tests in your environment; this planning task did not rerun them.

Still planned: real provider integration by Om; semantic accuracy and varied project-type testing; project-type applicability scoring; fuller per-item editing/checklist/question changes; clarification semantic and conflict/dependency reassessment; semantic scope comparison and version UI; PDF export; draft recovery and frontend; PostgreSQL/Supabase verification if chosen; public-deployment security and actual deployment. Do not claim any of these are complete just because they appear in this document. Existing analysis accepts one original request per project; any extension for agreed scope changes must preserve the original and history and be agreed through the contract. No external integrations or additional features beyond the registry are authorised here.

## 8. Common integration fixture and acceptance flow

Use this synthetic request for the first cross-team test:

> Build a five-page website with a contact form. Make it modern and deliver it ASAP.

Expected starter flow:

1. Create project (`revision: 0`), then analyze using expected revision 0. Demo mode only accepts this sample and does not call live AI. `analysis_mode` makes that distinction explicit.
2. Expect five-page website and contact form confirmed; modern and ASAP unclear; budget and other unspecified decisions missing. Initial starter score **40.0** and two confirmed checklist items.
3. Use actual returned question ID for deadline; submit `Deliver by 20 December 2026` as an illustrative client answer with latest revision. Pending answer must not change score or confirmed scope.
4. Approve with new clarification ID, latest revision and explicit `client_confirmed:true`. Starter score becomes **45.0**. The critical risk remains open/needs review until explicitly reviewed and resolved. Never attest on behalf of a real client without genuine confirmation.
5. Inspect updated brief, source provenance, impact-map data, versions, baseline and export. Ensure stale writes return 409, workspace isolation is enforced, and deletion removes project and its snapshots.
6. Then run varied live requests when Om's service is ready; test missing/contradictory/negated requirements, invalid quotations and references, prompt injection, network failure, mobile/accessibility, edits and scope change. Keep fixtures labelled as synthetic and don't claim model accuracy from demo tests.

## 9. Shared round plan and integration sequence

Round 1 — Plan: understand problem, genuine user research/evidence, target users/needs, solution/value, workflow, features, stack/data sources, architecture, privacy/security/human oversight, role allocation, impact. Plan only before official build window unless event permits otherwise. Round 1 scoring: understanding 25, solution 25, technical plan 20, originality 15, feasibility/scope 15.

Round 2 — Build: functional end-to-end MVP; initial three named innovations; source repository and deployment/demo; architecture, tools/models disclosure, testing/feedback where available, individual contributions. Score: workflow 30, technical depth/reliability 25, progress 20, three improvements 15, usability 10.

Round 3 — Finish: complete core/innovations, improve accuracy and reliability, polish accessibility/usability, test varied requests and collect real feedback, document changes, limitations, privacy/security, roadmap, final repository/demo/presentation and actual contributions. Score: completeness 25, three improvements 20, reliability 20, usability/fit 20, documentation/roadmap 15.

Proposed 24-hour schedule inherited from the team draft (verify event timings; only announced stages apply):

| Build hours | Yash — Backend | Om — AI | Sahil — Frontend |
|---|---|---|---|
| 0–2 | Data contract, backend setup | AI pipeline setup | Frontend setup |
| 2–7 | APIs and brief generation | Extraction/classification | Input and analysis UI |
| 7–12 | Clarification engine | Evidence and risk engine | Evidence/readiness UI |
| 12–16 | Integrate state updates | Impact analysis/questions | Graph/clarification UI |
| 16–19 | Version/persistence if feasible | AI evaluation/scope analysis | Editor/history/export |
| 19–22 | Security/testing/deployment | Accuracy/edge cases | Responsive design/usability |
| 22–24 | Release/contribution records | AI documentation/demo | Demo preparation |

Prioritise a complete core workflow, then three innovations and initial Decision Impact Mapping/source tracking, then other advanced/supporting features if time permits. Proposed evaluation targets: 30+ structured scenarios and feedback from 5–10 users where available; these are targets, not achieved results.

## 10. Shared quality and release rules

- No guessed facts in confirmed scope. Only confirmed deliverables enter checklist; unresolved details stay labelled. Exact evidence is necessary but not sufficient; human review matters.
- Keep confidential information out of logs, provider secrets server-side, disclose cloud AI processing, minimise persistence, allow deletion, and use secure remote connections. Do not claim production-grade auth from prototype tokens. For public deployment, address previously identified authentication, rate limits, retention, HTTPS and safe logging requirements.
- Never pretend a demo is a live AI result, never show a nonfunctional control as working, never fake progress or metrics. Keep errors actionable.
- All three members coordinate the shared contract before changes, review integration, test their modules and the complete flow, and document actual contributions, significant AI help and reused material. Only use code in accordance with the event rules.
- Future after event (not build requirements): multi-document analysis, email/chat import, client portal and collaboration, estimation assistance, enhanced scope/dependency intelligence, project-management integrations, multilingual/industry support, formal sign-off, enterprise controls. Do not implement these in the hackathon unless separately agreed.

## Appendix: Existing AI sample response (synthetic)

```json
{
  "project_type": "website",
  "requirements": [
    {
      "id": "r1",
      "title": "Website",
      "statement": "Build a five-page website",
      "category": "scope",
      "status": "confirmed",
      "evidence": "Build a five-page website",
      "deliverable": true
    },
    {
      "id": "r2",
      "title": "Contact form",
      "statement": "Include a contact form",
      "category": "functional",
      "status": "confirmed",
      "evidence": "with a contact form",
      "deliverable": true
    },
    {
      "id": "r3",
      "title": "Design direction",
      "statement": "Modern design needs clarification",
      "category": "design",
      "status": "unclear",
      "evidence": "modern",
      "deliverable": false
    },
    {
      "id": "r4",
      "title": "Deadline",
      "statement": "Exact deadline not defined",
      "category": "timeline",
      "status": "unclear",
      "evidence": "ASAP",
      "deliverable": false
    },
    {
      "id": "r5",
      "title": "Budget",
      "statement": "Budget not specified",
      "category": "budget",
      "status": "missing",
      "evidence": null,
      "deliverable": false
    },
    {
      "id": "r6",
      "title": "Content ownership",
      "statement": "Content responsibility not specified",
      "category": "responsibilities",
      "status": "missing",
      "evidence": null,
      "deliverable": false
    },
    {
      "id": "r7",
      "title": "Acceptance criteria",
      "statement": "Acceptance criteria not specified",
      "category": "acceptance",
      "status": "missing",
      "evidence": null,
      "deliverable": false
    },
    {
      "id": "r8",
      "title": "Project objective",
      "statement": "Business objective not specified",
      "category": "objectives",
      "status": "missing",
      "evidence": null,
      "deliverable": false
    },
    {
      "id": "r9",
      "title": "Technical constraints",
      "statement": "Technical constraints not specified",
      "category": "technical",
      "status": "missing",
      "evidence": null,
      "deliverable": false
    }
  ],
  "risks": [
    {
      "id": "risk1",
      "requirement_ids": [
        "r4"
      ],
      "type": "blocker",
      "severity": "critical",
      "description": "An exact deadline is needed before committing to a schedule."
    }
  ],
  "questions": [
    {
      "id": "q1",
      "requirement_id": "r4",
      "question": "What is the exact delivery deadline?",
      "priority": "critical"
    },
    {
      "id": "q2",
      "requirement_id": "r3",
      "question": "What design style or reference should be used?",
      "priority": "high"
    },
    {
      "id": "q3",
      "requirement_id": "r5",
      "question": "What is the budget?",
      "priority": "high"
    }
  ],
  "dependencies": [
    {
      "requirement_id": "r4",
      "affected_area": "Delivery planning",
      "explanation": "Scheduling depends on the agreed deadline."
    },
    {
      "requirement_id": "r3",
      "affected_area": "UI design",
      "explanation": "Design direction affects the initial visual design."
    }
  ]
}
```
