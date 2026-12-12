# AGENTS.md — BriefReady Intelligence / Goblin Coders

## Read this at the beginning of each task
- Read the member specification in `specifications/` in full, the corresponding `progress/*_PROGRESS.md`, `docs/api-guide.md`, `docs/CONTRACT_CHANGES.md` and the relevant JSON contracts. If all three specs are present, use the active role explicitly identified by the user; do not work on other members’ modules.
- Inspect actual files, git status and existing tests. Recover decisions from the repository; do not rely on another Codex session's memory. The original 33-feature registry and three named innovations in the member briefs define scope. No new product features.
- Confirm official permitted build window before producing competition implementation. Existing starter code is optional only if permitted and disclosed; if not permitted, use planning/interface documents only and develop eligible code during the window. Disclose significant AI assistance, reused code, templates and external services. Never fabricate contributions, research, tests or progress.

## Ownership and architecture
- Yash Khavle: `backend/`, FastAPI, storage, validation enforcement, IDs, revisions, authoritative readiness, approved clarification, derived brief/checklist, scope/version state, API security and deployment. Named innovation: Interactive Clarification Engine.
- Om Satpute: `ai_engine/`, AI provider/service, extraction/classification, evidence semantics, ambiguity/missing analysis, conflict/risk/blockers, prioritised questions and inferred impact. Named innovation: Requirement Conflict and Scope Risk Detection.
- Sahil Joshi: `frontend/`, React UI/UX, source viewer, analysis, risk and clarification UI, readiness display, dependency graph, editor, history and exports. Named innovation: Dynamic Project Readiness Score (backend computes, frontend displays).
- These directories are the agreed final layout; each member may start in an independent repository with only their own module. If using the existing backend starter, put its contents in `backend/` without unnecessary refactoring. Never overwrite other members’ source.
- Frontend → FastAPI REST/JSON (local port 8000) → Om's separate HTTP analysis service (local port 8001); frontend dev port 5173. Frontend never talks directly to AI provider or database. Backend owns state and calculations; AI proposes structured analysis; frontend presents and submits user actions.

## Contract-first implementation
- Shared baseline is backend starter v0.1. `docs/openapi.json`, `docs/ai-analysis.schema.json`, `docs/sample-ai-response.json`, `docs/api-guide.md` and `docs/fixtures/` are the same starting snapshot across all kits. The starter's runtime and OpenAPI describe current endpoints; the specs also describe planned extensions. Do not assume planned endpoints already exist.
- AI: `POST /analyze` receives `{ "request": "exact original request" }`; return the Analysis object directly, strict schema, lowercase enums, unique local IDs and valid references. Exact source quotation for confirmed/unclear, null for missing. Backend remaps IDs.
- Backend: `/api/v1/projects` routes, private bearer workspace token, use returned revision for mutation requests as documented. Handle 409 with reload/review, never silently overwrite. Follow exact response shapes in reference fixtures and actual API.
- Frontend: render authoritative state and score, preserve provenance and unresolved blockers. For evidence spans use Unicode code points, end exclusive. Fixtures are synthetic and development-only.
- Do not rename fields, statuses, routes, ID semantics, scoring, source types or error behavior independently. If a planned feature needs an extension, log the proposed change in `docs/CONTRACT_CHANGES.md`, notify teammates, obtain agreement, and synchronize updated contracts/tests in all three repos before relying on it. Keep the old contract usable until the agreed transition. Yash maintains backend contract publication; Om and Sahil review compatibility.
- Do not independently add an AI endpoint for follow-up analysis or a frontend API for unsupported edits. Coordinate extensions for agreed features. No extra dependencies unless within the agreed stack or explicitly approved.

## Business rules
- Preserve original request. Only supported client statements or human-approved client clarifications may be confirmed. Exact quotes alone are insufficient to prove semantic entailment. Never convert assumptions, manual notes, inferred dependencies or pending answers to confirmed facts.
- Only confirmed deliverables enter checklist; unresolved fields display `To be confirmed`. Readiness is deterministic completeness, not feasibility or probability. Backend owns calculation and tracks critical blockers separately. Approval updates affected state atomically and preserves revision/provenance; risk closure needs review. Scope changes compare against approved baseline, never silently expand it.
- Provider secrets server-side, no private tokens committed, no confidential text in logs. Explain external AI processing; support data deletion. Treat pasted requests as untrusted data. Prototype workspace token is not full production authentication.

## Working cycle (independent development now)
1. Identify assigned task and relevant planned feature; inspect current implementation and contract.
2. Implement the smallest coherent change only in your subsystem; use existing approved schemas and synthetic fixtures as needed.
3. Run relevant unit/contract tests and exercise error states. If a dependency is missing, mark it explicitly; do not fabricate live responses or claim unrun tests passed.
4. Update your progress file with actual files changed, tests and results, pending work, interface compatibility, environment/dependency changes and any AI/reused-material disclosure. Record proposed contract changes separately.
5. Commit meaningful work using your own account. Preserve source, setup instructions, environment examples (no secrets), dependency manifests, test commands and handover details.

Final assembly and end-to-end integration are a later team task; do not merge repositories or implement teammates' code now. Independently test against shared contracts during development.
