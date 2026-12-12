# What BriefReady Intelligence does

BriefReady helps freelancers, agencies and small software teams turn a client's informal project request into a structured, evidence-backed project brief. It distinguishes confirmed requirements, unclear decisions and missing information, then helps the user clarify the scope before committing to delivery.

Team Goblin Coders built three cooperating modules. Yash Khavle owns the FastAPI backend and Interactive Clarification Engine. Om Satpute owns AI extraction, conflict analysis and scope-risk detection. Sahil Joshi owns the React interface and readiness visualization. The backend calculates the authoritative readiness score.

## User workflow

1. Create an account or sign in.
2. Create a project with a title and original client request.
3. Analyze the request. In HTTP mode the backend sends its original text to Om's service, which calls Gemini.
4. Inspect requirements, evidence highlights, risks, clarification questions and inferred dependencies.
5. Record a client answer as a draft. Approve it after confirming its source. The backend validates the answer and updates provenance, readiness, brief and checklist in one revision.
6. Review risks explicitly, edit the brief title or manual notes, approve a scope baseline and compare proposed scope.
7. Review historical snapshots, copy content, download Markdown or print/save PDF.

## Important behavior

- Original client input is preserved. Every state mutation uses a revision check to prevent stale overwrites.
- Only confirmed deliverables enter the checklist. Missing details show “To be confirmed.”
- Draft answers preserve the existing confirmed scope. Vague answers are rejected during drafting and approval.
- Clarification approval leaves related risks requiring review. Inferred impact relationships remain suggestions.
- Readiness measures weighted completeness. The current implementation uses fixed category weights.
- Project analysis runs once per project. A failed analysis leaves the revision unchanged and can be retried.
- Scope comparison uses normalized exact statement matching. The user explicitly approves a baseline.
- Authentication uses a local account database with salted scrypt password hashes. Session credentials expire after 12 hours and are revoked on logout.

## Demonstration and live analysis

The backend's `AI_MODE=demo` supports one labelled synthetic website request. Its expected initial readiness is 40%, with two confirmed checklist entries. Approving the sample deadline raises readiness to 45%.

`AI_MODE=http` uses Gemini through the AI service. The most recently tested model is `gemini-2.5-flash-lite`. Live model outputs vary and undergo schema, reference and evidence validation before storage. External processing requires a configured Gemini account and available quota.

The interface supports a project dashboard, seven project-review views, dark/light themes, opt-in tab draft recovery and phone/tablet layouts. See [the handover status](00_AI_HANDOFF.md) for planned capabilities and remaining verification.
