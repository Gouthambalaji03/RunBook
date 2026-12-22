# Requirements

## Roles
- **Engineer**: create/edit runbooks, create postmortems, view all.
- **Admin**: also verify/unverify and delete runbooks.
- Sign-up creates engineers. Role choice at sign-up is dev-only (`NODE_ENV !== production`).

## Functional
| ID | Requirement |
|----|-------------|
| R1 | Register, login (JWT, 7d), session restore via `/auth/me`; 401 logs out. |
| R2 | List runbooks, filter by service, severity (P1-P4), text search; verified first. |
| R3 | Create runbook (title, service, severity, errorType, Markdown content). |
| R4 | Edit runbook; a content change snapshots the old content (version history) and clears verification. |
| R5 | Admin toggles verified; admin deletes (linked postmortems are unlinked). |
| R6 | Runbook detail renders Markdown, version history drawer, linked postmortems. |
| R7 | Create/list postmortems, optionally linked to a runbook. |
| R8 | Edit/delete a postmortem: author or admin only. |

## Non-functional
- Zod validation on every write; consistent `{success,data,message}` / `{success:false,message,errors}`.
- Helmet, CORS limited to `CLIENT_URL`, 1 MB body limit.

## End-to-end flow
Register/Login -> Dashboard (filter/search) -> Runbook detail -> Edit (version bump) -> Admin verify -> Postmortems page -> Link postmortem to runbook.

## Known gaps
Pagination and auth rate limiting intentionally out of scope.
