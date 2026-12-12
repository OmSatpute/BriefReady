# BriefReady — start here

This handover describes the combined project as tested on 11 December 2026. Read these files in order.

1. [Project overview](01_PROJECT_OVERVIEW.md) explains the product, workflow and current scope.
2. [Project structure](02_PROJECT_STRUCTURE.md) maps implementation files and ownership.
3. [Setup and deployment](03_SETUP_AND_DEPLOYMENT.md) explains installation, environment settings, service startup, persistence and verification.

## Current state

The three modules are assembled. Users register and sign in using email and password. Accounts, project state and immutable snapshots use SQLite. The frontend restores its session after a refresh in the same tab. Gemini analysis runs through the separate AI service.

The latest verification passed 61 tests and a production frontend build. Live Gemini checks covered the standard sample, a mobile-app request with prompt injection, and contradictory requirements. The contradiction case required an explicit retry after an invalid response. Provider availability and semantic accuracy still need ongoing evaluation.

## Source of truth for the receiving AI

Use the current code, [published OpenAPI](docs/openapi.json), [AI schema](docs/ai-analysis.schema.json), and [API guide](docs/api-guide.md) for integration. The original member specifications record the agreed scope. Existing member handover files contain historical token-login instructions. The combined project now requires account sessions for project access.

The newest sections of [Yash's progress log](progress/YASH_PROGRESS.md) contain the full 33-feature audit and its remediation results. Earlier entries and the original contract hash manifest describe historical baselines. The README's older statement that live Gemini was unverified has been superseded by the latest audit.

## Remaining work

Planned extensions include per-item brief/checklist/question editing, project-type category applicability, semantic scope comparison and semantic reassessment after clarifications. Login recovery and email verification are unfinished. Full accessibility evaluation, PDF visual inspection, real-user feedback and public deployment verification remain open.

Treat the five reproduced audit defects and these unfinished extensions separately when planning work. The defect fixes cover extraction/source wording agreement, vague-answer validation, password-input redaction, bounded provider retries and browser test corrections.

## Transfer contents

Transfer the source modules, shared docs, specifications, progress logs, dependency manifests and frontend lockfile. Recreate dependencies and environments on the destination machine.

Exclude private `.env` files, local SQLite databases, `.venv/`, `node_modules/`, generated `dist/`, caches and `test-results/` from a clean source handoff. The local database and test evidence contain QA accounts and deliberately invalid test data. A migration of real users/projects needs a separately authorized database backup. Obtain Gemini credentials directly from the deployment owner and configure them privately.

No hosting account, domain or target platform has been selected. The deployment guide therefore specifies service requirements and commands that the receiving AI can map onto the chosen platform.
