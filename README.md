# Runbook

A clean, production-structured MERN stack application for engineering teams to manage **Runbooks** (step-by-step incident fixes in Markdown with automatic version history) and **Postmortems** (blameless incident reviews linked to runbooks).

**Problem it solves:** During production outages, engineers lose critical time hunting through Slack threads, wikis, and stale docs to find proven fixes—and after resolution, teams often lose track of root causes and follow-up actions. Runbook brings live triage guides and post-incident reviews together in one structured workspace.

---

## Features & Functionality

- **Authentication & Role-Based Access Control (RBAC):** JWT-based login/registration with `bcryptjs` password hashing, session hydration via `/api/auth/me` (returning `401` if a user is deleted), and automatic logout on `401`. Role selection at sign-up is restricted to development (`NODE_ENV !== 'production'`); production sign-ups are always `engineer`.
- **Quick Triage Dashboard:** Filter runbooks by `service` (populated dynamically from existing records), `severity` (`P1`–`P4` pills), and debounced case-insensitive search (`title`, `errorType`, `service`) with regex escaping. Verified runbooks are sorted first.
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
│   ├── tests/api.test.js      # 11 Jest + Supertest integration tests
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
│   └── requirements.md        # Functional & non-functional spec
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

Test coverage (`Server/tests/api.test.js` — 11 integration tests):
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

<!-- TODO: Capture screenshots into docs/screenshots/ and replace the placeholders below -->
- Login & Register: `docs/screenshots/login.png`
- Quick Triage Dashboard: `docs/screenshots/dashboard.png`
- Runbook Detail & Version History Drawer: `docs/screenshots/detail-history.png`
- Postmortems Timeline & Linked Runbooks: `docs/screenshots/postmortems.png`
- Demo video / live URL: *(add link if recorded/deployed)*

---

## AI Development Experience (Code0)

<!-- TODO: Replace with 3-5 genuine development tasks completed using the Code0 VS Code extension (frigga.code0). Include what you asked, how Code0 helped, what you independently verified, and the final outcome. -->

| # | Task | How Code0 (`frigga.code0`) Helped | What I Independently Verified | Outcome |
|---|------|----------------------------------|-------------------------------|---------|
| 1 | *(e.g. Planning Step 1 fixes)* | Created an isolated branch and structured task plan in the CodeZero Tasks panel | Reviewed plan scope against `docs/requirements.md` | *(fill in)* |
| 2 | *(Task 2)* | *(fill in)* | *(fill in)* | *(fill in)* |
| 3 | *(Task 3)* | *(fill in)* | *(fill in)* | *(fill in)* |

---

## Known Limitations

- **No pagination:** `GET /api/runbooks` and `GET /api/postmortems` return all matching documents (suitable for small teams; would add cursor/page pagination at larger scale).
- **No auth rate limiting:** `/api/auth/login` and `/api/auth/register` do not yet enforce request throttling (would add `express-rate-limit` for production exposure).
- **Stateless JWT on most routes:** Only `/api/auth/me` re-checks MongoDB for deleted users; other protected routes trust the signed JWT payload until expiry (`7d`).
- **Query param validation:** `GET /api/runbooks` does not reject unknown `severity` values or cap `q` string length (it safely escapes regex metacharacters, so ReDoS/injection is prevented).
- **Embedded version history:** `previousVersions` is stored inside the `Runbook` document without a revision cap (would move to a separate collection for very high edit volumes).
- **No frontend automated tests:** Automated coverage currently focuses on backend API integration tests (`Server/tests/api.test.js`) plus manual UI checks and Vite production build verification.
