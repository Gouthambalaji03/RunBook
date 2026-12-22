# Runbook

A clean, production-structured MERN stack application for engineering teams to manage **Runbooks** (step-by-step incident fixes in Markdown with automatic version history) and **Postmortems** (blameless incident reviews linked to runbooks).

---

## Tech Stack

- **Backend (`/server`):** Node.js, Express, MongoDB, Mongoose, Zod, JWT (`jsonwebtoken`), `bcryptjs`, Helmet, CORS, dotenv
- **Testing:** Jest, Supertest
- **Frontend (`/client`):** React (Vite), React Router, Tailwind CSS, Axios, `react-markdown`, `lucide-react`

---

## Project Structure

```text
runbook/
├── server/
│   ├── src/
│   │   ├── config/db.js
│   │   ├── models/            # User, Runbook, Postmortem
│   │   ├── validators/        # Zod schemas
│   │   ├── middleware/        # verifyJWT, requireRole, validate, errorHandler
│   │   ├── utils/             # asyncHandler, AppError
│   │   ├── controllers/       # auth, runbook, postmortem
│   │   ├── routes/            # auth, runbook, postmortem
│   │   ├── seed/seed.js       # Sample admin, engineer, 4 runbooks, 2 postmortems
│   │   ├── app.js
│   │   └── server.js
│   ├── tests/api.test.js      # 5 Jest + Supertest integration tests
│   ├── .env.example
│   └── package.json
├── client/
│   ├── src/
│   │   ├── api/               # axios instance + auth, runbook, postmortem APIs
│   │   ├── context/AuthContext.jsx
│   │   ├── components/        # Navbar, ProtectedRoute, filters, cards, modals, drawer
│   │   ├── pages/             # Login, Dashboard, RunbookDetail, Postmortems
│   │   ├── App.jsx
│   │   ├── main.jsx
│   │   └── index.css
│   ├── index.html
│   ├── vite.config.js
│   ├── .env.example
│   └── package.json
└── README.md
```

---

## Quick Start

### 1. Prerequisites
- Node.js 18+ (tested on Node 22)
- MongoDB running locally on `mongodb://localhost:27017` (or a MongoDB connection URI)

### 2. Configure Environment Variables

**Server (`server/.env`):**
```bash
cp server/.env.example server/.env
```
Update `JWT_SECRET` in `server/.env` to a strong secret. On Windows PowerShell:
```powershell
Copy-Item server/.env.example server/.env
```

**Client (`client/.env`):**
```powershell
Copy-Item client/.env.example client/.env
```
Default `VITE_API_URL` is `http://localhost:5000/api`.

### 3. Install Dependencies

```bash
cd server && npm install
cd ../client && npm install
```

### 4. Seed Sample Data

```bash
cd server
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
cd server
npm run dev
```

Terminal 2 (Frontend):
```bash
cd client
npm run dev
```

Open http://localhost:5173 in your browser.

---

## Running Backend Tests

Ensure MongoDB is reachable (tests use `MONGO_URI_TEST` or `mongodb://127.0.0.1:27017/runbook_test` so your dev database is untouched):

```bash
cd server
npm test
```

Test coverage (`server/tests/api.test.js`):
1. Unauthenticated `GET /api/runbooks` returns `401`.
2. Invalid `POST /api/runbooks` payload returns `400` with Zod field errors.
3. `PUT /api/runbooks/:id` with updated content increments `version` (`1` -> `2`) and snapshots the old content in `previousVersions`.
4. `PATCH /api/runbooks/:id/verify` returns `403` for `engineer` and `200` for `admin`.
5. Creating a Postmortem with a `runbookId` returns it inside `linkedPostmortems` on `GET /api/runbooks/:id`.

---

## API Overview

All responses follow a standard envelope:
- **Success:** `{ "success": true, "data": ..., "message": "..." }`
- **Error:** `{ "success": false, "message": "...", "errors": [{ "field": "...", "message": "..." }] }`

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| `POST` | `/api/auth/register` | Public | Register a new user (`engineer` or `admin`) |
| `POST` | `/api/auth/login` | Public | Authenticate and receive JWT |
| `GET` | `/api/auth/me` | Protected | Return current authenticated user |
| `GET` | `/api/runbooks` | Protected | Filter by `service`, `severity`, `q`; returns `{ runbooks, services }` |
| `GET` | `/api/runbooks/:id` | Protected | Runbook detail (with `previousVersions`) and `linkedPostmortems` |
| `POST` | `/api/runbooks` | Protected | Create a runbook (`v1`, unverified) |
| `PUT` | `/api/runbooks/:id` | Protected | Update runbook; snapshots previous Markdown content on change |
| `PATCH` | `/api/runbooks/:id/verify` | Admin | Toggle `isVerified` |
| `DELETE` | `/api/runbooks/:id` | Admin | Delete runbook and unlink referencing postmortems |
| `GET` | `/api/postmortems` | Protected | List all postmortems newest incident first |
| `POST` | `/api/postmortems` | Protected | Create a postmortem optionally linked to a runbook |
| `GET` | `/api/health` | Public | Health check |
