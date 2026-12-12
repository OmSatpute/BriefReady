# BriefReady frontend

Sahil Joshi’s React workspace for BriefReady Intelligence. The frontend reads project state from Yash’s FastAPI service. Om’s analysis service is reached through that backend.

## Run locally

Use Node.js 22.12+ or 24 and pnpm 11. From the extracted development kit:

```powershell
cd frontend
pnpm install --frozen-lockfile
pnpm dev
```

Open http://localhost:5173. The default API base is `http://127.0.0.1:8000/api/v1`. To use a different backend, copy `.env.example` to `.env.local`, set `VITE_API_BASE_URL`, and restart Vite. Remote APIs require HTTPS. The backend must allow the frontend origin through CORS. Choose Create an account or sign in with your email and password to open your projects. Keep tokens and AI provider credentials out of Vite environment variables.

## Verify

```powershell
pnpm test
pnpm exec playwright install chromium --only-shell
pnpm test:ui
pnpm build
```

The Node contract tests and Playwright workflow tests use the sibling `../docs/fixtures/` directory from the kit. Keep that directory at the same relative location when combining the modules. Playwright intercepts API traffic in the test browser and starts its own Vite server on port 4173. The application itself always uses the configured backend. To preview the optimized build locally on the backend’s default allowed origin, stop the dev server and run `pnpm preview --port 5173`.

## Integration walkthrough

1. Open a private workspace, create a project, and load the synthetic sample from the backend. Create saves the original request. Select **Analyze request** to start analysis.
2. Open **Requirement analysis**, inspect a source quotation, and check **Readiness**. In the v0.1 demo the first score is 40%, with two confirmed deliverables.
3. From **Clarifications**, record the illustrative deadline answer in the fixture. Verify that pending status leaves readiness at 40%. Explicit client confirmation and approval raise it to 45%. The deadline’s evidence now points to the approved answer.
4. Open **Risk review** and review the linked deadline before supplying a resolution note. Check that the critical blocker stays visible until the server resolves it.
5. Inspect the inferred impact relationships. Open **Project brief** to edit the title and personal notes, copy sections, download Markdown or print to PDF. In **Version history**, review and approve the baseline, compare scope, or inspect two saved revisions.
6. Reopen the project from **Projects**. Deletion requires a separate confirmation and removes the project and snapshots on the backend.

## Integration details

- React, Vite, Tailwind, Lucide, a locally adapted shadcn/ui button with Radix Slot and class-variance-authority, React Flow, native progress elements and browser print. The category chart uses server-provided percentages directly.
- Most reads use the full project response. Mutations submit the current revision and replace the project with the returned state. A 409 reloads the project and requires review before resubmission. Scope checks use the server’s normalized statement comparison. A snapshot comparison displays field changes between two retrieved revisions.
- The token stays in memory. Unsaved text survives in-app navigation. Enabling **Recover drafts in this tab** also saves drafts to session storage, scoped to the backend and a digest of the account identifier. Disabling it clears the tab’s stored drafts. Use it only on a trusted device. Theme preference is stored separately.
- v0.1 supports title and notes edits. Per-item persisted requirement, checklist and question edits require a team-approved backend extension. The source viewer uses Unicode code point offsets for original evidence and linked approved answer IDs for clarification provenance.
- For Vercel integration, select `frontend/` as the root, set the public HTTPS API base, build with `pnpm build`, and serve `dist/`. Publish once the team confirms the backend, CORS origin and event deployment arrangements.

## Design and contribution

Nine editable wireframes cover the project list, input, evidence review, readiness, risks, clarifications, impact, brief and history. The example data shown in the wireframes is synthetic. [Figma wireframes](https://www.figma.com/design/3PKYfMqSlNRNAFzIeW5C9A)

Codex assisted with the wireframes, source, tests and setup documentation during the confirmed build window. The team supplied the v0.1 contract and synthetic fixtures. Actual verification and remaining dependencies are recorded in [Sahil’s progress log](../progress/SAHIL_PROGRESS.md).

