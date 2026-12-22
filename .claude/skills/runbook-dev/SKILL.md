---
name: runbook-dev
description: Conventions and workflow for developing the Runbook MERN app (add endpoint, page, or fix a bug). Use for any change in Server/ or Client/.
---

# Runbook dev workflow
1. Read `CLAUDE.md` and `docs/requirements.md`; open only the files the change touches.
2. New API endpoint: Zod schema in `Server/src/validators` -> controller wrapped in `asyncHandler` -> route (use `verifyJWT`, `requireRole('admin')` when needed). Throw `AppError` for failures.
3. New UI: API call in `Client/src/api`, state in the page, reuse existing components; show loading, error and empty states.
4. Verify: add or adjust one test in `Server/tests/api.test.js`, run `npm test -- -t "<name>"`, then `npm run build` in Client.
5. Update `docs/requirements.md` if behavior changed.

## Checklist
- Auth/role checks server-side; ids validated (CastError -> 400).
- No secrets in code; `.env.example` updated for new vars.
- Consistent response envelope.
