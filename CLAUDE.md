# Runbook (MERN)
Runbooks (Markdown incident fixes, auto version history) + Postmortems linked to runbooks.

## Layout
- `Server/` Express + Mongoose + Zod. Flow: routes -> validate -> controller -> model. Errors via `AppError` + `error.middleware`. Responses: `{ success, data, message }`.
- `Client/` React (Vite) + Tailwind v4. `api/` (axios) -> `context/AuthContext` -> `pages/` + `components/`.

## Commands
- Server: `npm run dev | seed | test` (needs MongoDB; tests use `runbook_test` DB)
- Client: `npm run dev | build`

## Rules
- Keep it simple; no new deps without need. Validate all input with Zod in `validators/`.
- Admin-only: verify/delete runbooks. Role is never client-trusted in production.
- Never commit `.env`. Update `docs/requirements.md` when behavior changes.
- Be token-lean: read only the files you need; run targeted tests, not full suites, unless asked.
