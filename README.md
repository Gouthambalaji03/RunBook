# Runbook

A clean, production-structured MERN stack application for engineering teams to manage **Runbooks** (step-by-step incident fixes in Markdown with automatic version history) and **Postmortems** (blameless incident reviews linked to runbooks).

**Problem it solves:** During production outages, engineers lose critical time hunting through Slack threads, wikis, and stale docs to find proven fixes—and after resolution, teams often lose track of root causes and follow-up actions. Runbook brings live triage guides and post-incident reviews together in one structured workspace.

---

## Features & Functionality

- **Authentication & Role-Based Access Control (RBAC):** Separate `/login` and `/register` routes with JWT authentication, `bcryptjs` password hashing, session hydration via `/api/auth/me` (returning `401` if a user is deleted), and automatic logout on `401`. Role selection at sign-up is restricted to development (`NODE_ENV !== 'production'`); production sign-ups are always `engineer`.
- **Quick Triage Dashboard:** Filter runbooks by `service` (populated dynamically from existing records), `severity` (`P1`–`P4` pills), and debounced case-insensitive search (`title`, `errorType`, `service`) with regex escaping. Active filters sync to URL query params (`?service=&severity=&q=`) so links are shareable and survive refresh, and verified runbooks always sort first.
- **Markdown Runbooks with Live Preview:** Create and edit runbooks in Markdown with a Write/Preview toggle powered by `react-markdown`, styled code blocks, headings, lists, and blockquotes.
- **Automatic Version History & Verification Reset:** Editing a runbook's Markdown content automatically snapshots the previous version (`version`, `content`, `updatedBy`, `updatedAt`) into `previousVersions`, bumps `version`, and clears `isVerified` until an admin re-verifies it. Metadata-only edits preserve both version and verification status.
- **Admin Controls:** Only `admin` users can verify/unverify or delete runbooks. Deleting a runbook cleanly unlinks associated postmortems (`runbookId: null`) so incident history is never lost.
- **Postmortems (Full CRUD with Ownership Enforcement):** Log, view, edit, and delete postmortems (incident date, root cause, resolution summary, newline-separated action items, optional linked runbook). Editing or deleting a postmortem is restricted to its author or an admin, with inline delete confirmation.
- **Standardized Validation & Error Handling:** Zod schema validation on all write endpoints with field-level error messages, plus a global Express error handler converting `CastError`, duplicate keys, malformed JSON, JWT errors, and unexpected failures into a consistent envelope.

---

## Tech Stack

- **Backend (`/Server`):** Node.js, Express 4, MongoDB, Mongoose 8, Zod, JWT (`jsonwebtoken`), `bcryptjs`, Helmet, CORS, dotenv
- **Testing:** Jest, Supertest
- **Frontend (`/Client`):** React 18 (Vite 6), React Router 6, Tailwind CSS v4, Axios, `react-markdown`, `lucide-react`

---

## Application Architecture

```mermaid
flowchart LR
  User["Browser (User)"] --> Pages["Pages & Modals (React)"]
  Pages --> Context["AuthContext"]
  Pages --> Api["API Layer (axios.js + interceptors)"]
  Api -->|"HTTP + Bearer JWT"| App["Express app.js"]
  App --> GlobalMW["helmet · cors · express.json"]
  GlobalMW --> Routes["Routes (/auth · /runbooks · /postmortems)"]
  Routes --> AuthMW["verifyJWT / requireRole"]
  AuthMW --> ValMW["validate(Zod schema)"]
  ValMW --> Controllers["Controllers (asyncHandler)"]
  Controllers --> Models["Mongoose Models (User · Runbook · Postmortem)"]
  Models --> DB[("MongoDB")]
  Controllers -->|"next(err)"| ErrMW["error.middleware.js"]
```

### Project Structure

```text
RunBook/
├── Server/
│   ├── src/
│   │   ├── config/db.js
│   │   ├── models/            # User, Runbook, Postmortem
│   │   ├── validators/        # Zod schemas
│   │   ├── middleware/        # verifyJWT, requireRole, validate, errorHandler
│   │   ├── utils/             # asyncHandler, AppError
│   │   ├── controllers/       # auth, runbook, postmortem
│   │   ├── routes/            # auth, runbook, postmortem
│   │   ├── seed/seed.js       # Sample admin, engineer, 4 runbooks, 2 postmortems
│   │   ├── app.js             # Express app exported separately for Supertest
│   │   └── server.js          # Env checks, DB connect, HTTP listener
│   ├── tests/api.test.js      # 14 Jest + Supertest integration tests
│   ├── .env.example
│   ├── .gitignore
│   └── package.json
├── Client/
│   ├── src/
│   │   ├── api/               # axios instance + auth, runbook, postmortem APIs
│   │   ├── context/AuthContext.jsx
│   │   ├── components/        # Navbar, ProtectedRoute, filters, cards, modals, drawer
│   │   ├── pages/             # Login, Dashboard, RunbookDetail, Postmortems
│   │   ├── App.jsx
│   │   ├── main.jsx
│   │   └── index.css          # Tailwind v4 + .markdown-body styles
│   ├── index.html
│   ├── vite.config.js
│   ├── .env.example
│   ├── .gitignore
│   └── package.json
├── docs/
│   ├── requirements.md        # Functional & non-functional spec
│   └── screenshots/           # App screenshots for README
├── .gitignore
└── README.md
```

---

## Quick Start

### 1. Prerequisites
- Node.js 18+ (tested on Node 22)
- MongoDB running locally on `mongodb://localhost:27017` (or a MongoDB connection URI)

### 2. Configure Environment Variables

Run from the repository root (`RunBook/`):

**Windows PowerShell:**
```powershell
Copy-Item Server\.env.example Server\.env
Copy-Item Client\.env.example Client\.env
```

**macOS / Linux:**
```bash
cp Server/.env.example Server/.env
cp Client/.env.example Client/.env
```

Generate a strong `JWT_SECRET` and paste it into `Server/.env`:
```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

Default `Client/.env` value: `VITE_API_URL=http://localhost:5000/api`.

### 3. Install Dependencies

```bash
cd Server && npm install
cd ../Client && npm install
```

### 4. Seed Sample Data

```bash
cd Server
npm run seed
```

Seeded accounts:
| Role | Email | Password |
|------|-------|----------|
| Admin | `admin@runbook.dev` | `password123` |
| Engineer | `engineer@runbook.dev` | `password123` |

Seeded records:
- 4 Markdown runbooks (`payments-api` P1 pre-verified at `v2` with `v1` history, `auth-service` P2, `redis-cache` P3, `orders-worker` P4)
- 2 postmortems linked to the `payments-api` and `auth-service` runbooks

### 5. Run the Application

Terminal 1 (Backend):
```bash
cd Server
npm run dev
```

Terminal 2 (Frontend):
```bash
cd Client
npm run dev
```

Open http://localhost:5173 in your browser.

---

## Running Backend Tests

Ensure MongoDB is reachable. Tests use `MONGO_URI_TEST` or `mongodb://127.0.0.1:27017/runbook_test` so your dev database is untouched:

```bash
cd Server
npm test
```

Test coverage (`Server/tests/api.test.js` — 14 integration tests):
1. Unauthenticated `GET /api/runbooks` returns `401`.
2. Invalid `POST /api/runbooks` payload returns `400` with Zod field errors.
3. `PUT /api/runbooks/:id` with updated content increments `version` (`1` → `2`) and snapshots the old content in `previousVersions`.
4. `PATCH /api/runbooks/:id/verify` returns `403` for `engineer` and `200` for `admin`.
5. Creating a postmortem with a `runbookId` returns it inside `linkedPostmortems` on `GET /api/runbooks/:id`.
6. Postmortem `PUT` / `DELETE` is restricted to the author or an admin (`403` for another engineer, `200` for author/admin).
7. Content edit clears `isVerified` (`true` → `false`) and bumps version, while metadata-only edit preserves both version and verification.
8. `DELETE /api/runbooks/:id` unlinks linked postmortems (`runbookId: null`) instead of deleting them.
9. `POST /api/auth/register` ignores `role: 'admin'` and forces `'engineer'` when `NODE_ENV=production`.
10. `GET /api/auth/me` returns `401` if the user document was deleted after login.
11. Malformed ObjectId on `GET /api/runbooks/:id` returns `400` (`Invalid resource ID`).
12. Valid non-existent ObjectId on `GET /api/runbooks/:id` returns `404` (`Runbook not found`).
13. Malformed JSON request body (`Content-Type: application/json`) triggers `entity.parse.failed` and returns `400` (`Invalid JSON payload`).
14. Empty `{}` `POST /api/runbooks` payload returns `400` with Zod errors for all 5 required fields.

To verify the frontend production bundle:
```bash
cd Client
npm run build
```

---

## API Overview

All responses follow a standard envelope:
- **Success:** `{ "success": true, "data": ..., "message": "..." }`
- **Error:** `{ "success": false, "message": "...", "errors": [{ "field": "...", "message": "..." }] }`

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| `POST` | `/api/auth/register` | Public | Register a new user (role choice is dev-only; always `engineer` when `NODE_ENV=production`) |
| `POST` | `/api/auth/login` | Public | Authenticate and receive JWT |
| `GET` | `/api/auth/me` | Protected | Return current authenticated user from MongoDB (`401` if deleted) |
| `GET` | `/api/runbooks` | Protected | Filter by `service`, `severity`, `q`; returns `{ runbooks, services }` sorted verified-first |
| `GET` | `/api/runbooks/:id` | Protected | Runbook detail (with `previousVersions`) and `linkedPostmortems` |
| `POST` | `/api/runbooks` | Protected | Create a runbook (`v1`, unverified) |
| `PUT` | `/api/runbooks/:id` | Protected | Update runbook; on content change snapshots old content, increments `version`, and clears `isVerified` |
| `PATCH` | `/api/runbooks/:id/verify` | Admin | Toggle `isVerified` |
| `DELETE` | `/api/runbooks/:id` | Admin | Delete runbook and set `runbookId: null` on linked postmortems |
| `GET` | `/api/postmortems` | Protected | List all postmortems sorted newest incident first |
| `POST` | `/api/postmortems` | Protected | Create a postmortem optionally linked to a runbook |
| `PUT` | `/api/postmortems/:id` | Author / Admin | Update a postmortem (`403` for other engineers) |
| `DELETE` | `/api/postmortems/:id` | Author / Admin | Delete a postmortem (`403` for other engineers) |
| `GET` | `/api/health` | Public | Health check |

---

## Screenshots / Demo

### Authentication (`/login` & `/register`)
| Login | Register |
|---|---|
| ![Login page](docs/screenshots/01-login.png) | ![Register page](docs/screenshots/02-register.png) |

### Quick Triage Dashboard (`/`)
| Admin View (`Maya Lin`) | Engineer View (`Alex Rivera`) |
|---|---|
| ![Dashboard admin view](docs/screenshots/03-dashboard-admin.png) | ![Dashboard engineer view](docs/screenshots/07-dashboard-engineer.png) |

### Runbook Detail — Side-by-Side RBAC (`/runbooks/:id`)
| Admin (`Unverify` & `Delete` enabled) | Engineer (`Edit` & `History` only) |
|---|---|
| ![Runbook detail admin view](docs/screenshots/04-runbook-detail-admin.png) | ![Runbook detail engineer view](docs/screenshots/09-runbook-detail-engineer.png) |

### Modals & Postmortems (`/postmortems`)
| New Runbook Modal (Markdown Write/Preview) | Log Postmortem Modal (Linked Runbook) |
|---|---|
| ![New Runbook modal](docs/screenshots/08-new-runbook-modal.png) | ![Log Postmortem modal](docs/screenshots/06-log-postmortem-modal.png) |

![Postmortems timeline](docs/screenshots/05-postmortems-admin.png)

- **Demo video:** *(add Loom / Drive link if recorded)*

---

## AI Development Experience (Code0)

I used the **Code0 / CodeZero VS Code extension (`frigga.code0`)** on OpenRouter's free tier (`Auto (free)`) alongside its built-in specialist agents (**Plan Mode**, **Security Reviewer**, **Bug Hunter**, and **Test Writer**) to plan changes, audit code, and spot missing tests—then independently verified every claim against the source files before accepting it.

| # | Activity & Code0 Agent | How Code0 (`frigga.code0`) Helped | What I Independently Verified | Final Outcome |
|---|------------------------|----------------------------------|-------------------------------|---------------|
| 1 | **Task Planning & Branch Isolation** (`Code-Zero` Plan Mode) | Created an isolated plan branch (`code0/...`) and structured the cleanup/test/README plan (`6b2a58639fdaa47ee654607b`) without modifying `main` directly. | Reviewed scope against `docs/requirements.md` and noticed OpenRouter's free tier hit `48/50` daily requests during planning, so I ran focused read-only reviews instead of letting an oversized task fail mid-run. | Kept `main` clean, implemented the planned edits locally, verified `11/11` tests + Vite build, and committed cleanly to `main` (`0bbd709`). |
| 2 | **Auth & RBAC Security Audit** (`Security Reviewer`) | Summarized `401` (`auth.middleware.js` / `auth.controller.js`) vs `403` (`role.middleware.js`) and flagged real trade-offs: no token revocation, long-lived `7d` JWTs, no auth rate limiting, and dev-only role signup. | Checked `Server/src/server.js` (lines 8–12) and caught a **false positive**: Code0 claimed `JWT_SECRET` was only checked at sign time, when `server.js` actually validates it and exits on boot (`signToken()` only re-checks as a safeguard when `app.js` is imported directly). | Confirmed auth/RBAC behavior is sound for scope and documented the real trade-offs (`7d` JWT, no revocation, no rate limiting) under **Known Limitations**. |
| 3 | **Runbook Versioning & Indexing Review** (`Bug Hunter`) | Accurately traced `previousVersions` snapshots, `isVerified` reset on content edit, and `{ service: 1, severity: 1 }`; caught two valid scale issues: unbounded `previousVersions` growth and unindexed `{ isVerified: -1, updatedAt: -1 }` sort / `$or` regex scans. | Checked `Server/src/controllers/runbook.controller.js` (lines 6–8) and corrected a minor wording inaccuracy: `escapeRegex` **escapes** regex metacharacters (`\\$&`) rather than stripping them. | Verified snapshot/reset logic and added the unindexed sort/regex search note to **Known Limitations**. |
| 4 | **Frontend Modal & Delete Error Review** (`Bug Hunter`) | Flagged a real UX improvement: the error banner in `PostmortemsPage.jsx` has no dismiss button and stays visible until the next successful fetch. Also noted tight coupling to the backend's `{ field, message }` error shape. | Checked both files and rejected two **false/overstated** findings: (a) `PostmortemsPage.handleDelete` resets `deletingId` and `confirmingDeleteId` inside `finally`, so failed deletes do **not** get stuck on `"Deleting..."`; (b) `RunbookFormModal.jsx` already includes `[isOpen, initialData]` in its reset `useEffect`. | Added a manual dismiss `×` button to the `PostmortemsPage` error banner and skipped unnecessary changes for the false positives. |
| 5 | **Backend Test Coverage Audit** (`Test Writer`) | Read `api.test.js` and `error.middleware.js` and identified real untested paths: `GET /api/runbooks/:id` returning `404` for a valid non-existent ObjectId, empty `{}` body validation, and malformed JSON (`entity.parse.failed` -> `400`). | Reviewed Code0's suggested test snippets and caught **two bugs** before copying them: (a) `error.middleware.js` (line 17) checks `err.type === 'entity.parse.failed'`, not `err.name`; (b) the malformed-JSON Supertest snippet omitted `.set('Content-Type', 'application/json')`, so `express.json()` wouldn't trigger. Also rejected creating separate duplicate test files instead of extending `api.test.js`. | Added corrected Tests 12–14 directly into `Server/tests/api.test.js` and verified `14/14` tests pass. |

**Key Takeaway:** Code0's specialist agents were genuinely useful for structured reviews and surfacing real scale/coverage gaps (like unindexed sorting and the missing `404` / malformed-JSON tests), while line-by-line verification caught concrete inaccuracies (`server.js` startup check, `finally` reset, `err.type` vs `err.name`, and missing `Content-Type` header).

---

## Known Limitations

- **No pagination:** `GET /api/runbooks` and `GET /api/postmortems` return all matching documents (suitable for small teams; would add cursor/page pagination at larger scale).
- **No auth rate limiting:** `/api/auth/login` and `/api/auth/register` do not yet enforce request throttling (would add `express-rate-limit` for production exposure).
- **Long-lived JWTs & no token revocation:** Tokens default to `7d` with no refresh/blocklist flow. Only `/api/auth/me` re-checks MongoDB for deleted users; other protected routes trust the signed JWT payload until expiry.
- **Unindexed sort & regex search:** `{ service: 1, severity: 1 }` accelerates dual-filter queries, while `{ isVerified: -1, updatedAt: -1 }` sorting and `$or` regex searches are unindexed (acceptable for small datasets; would add compound/text indexes at scale).
- **Query param validation:** `GET /api/runbooks` does not reject unknown `severity` values or cap `q` string length (it safely escapes regex metacharacters, preventing regex injection/ReDoS).
- **Embedded version history:** `previousVersions` is stored inside the `Runbook` document without a revision cap (would move to a separate collection for very high edit volumes).
- **No frontend automated tests:** Automated coverage currently focuses on backend API integration tests (`Server/tests/api.test.js`) plus manual UI checks and Vite production build verification.
