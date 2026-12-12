# 🎟️ Event Ticket Booking System

Full-stack TDD kata: **Node.js + Express + TypeScript** API with **SQLite** (real file DB), **JWT** auth with `admin` / `user` roles, and a **React + Vite + Tailwind** frontend.

## Quick start

```bash
# 1. Backend  (http://localhost:3000)
cd backend
npm install
npm run seed          # optional demo data: admin@example.com / adminpass123, user@example.com / password123
ADMIN_EMAIL=admin@example.com ADMIN_PASSWORD=adminpass123 JWT_SECRET=change-me npm run dev

# 2. Frontend (http://localhost:5173, proxies /api to the backend)
cd frontend
npm install
npm run dev
```

| Env var | Default | Purpose |
|---|---|---|
| `PORT` | `3000` | API port |
| `DB_FILE` | `ticket-booking.db` | SQLite file path |
| `JWT_SECRET` | dev-only value | **Set this in any real deployment** |
| `ADMIN_EMAIL` / `ADMIN_PASSWORD` | unset | If both set, an admin is created on startup |

## Running tests

```bash
cd backend  && npm test            # Jest + Supertest (real SQLite file per test)
cd frontend && npm test            # Vitest + Testing Library
./scripts/test-report.sh           # regenerates docs/TEST_REPORT.md (with coverage)
```

Latest run: **78 backend tests + 8 frontend tests passing, ~99% backend line coverage.** Full output: [`docs/TEST_REPORT.md`](docs/TEST_REPORT.md).

## Architecture

```
backend/src
  app.ts              createApp({ db, jwtSecret }): builds Express app (no port: testable with Supertest)
  server.ts           starts the server, seeds admin from env
  db.ts               SQLite schema (users, events, bookings)
  routes/             thin HTTP layer: parse input, call a service, shape the response
  services/           ALL business rules (AuthService, EventService, BookingService)
  middleware/         authenticate (JWT), requireRole, errorHandler
backend/tests
  unit/               service-layer tests against a real temp SQLite file
  integration/        HTTP tests with Supertest (status codes, RBAC)
frontend/src          React UI (auth, events, my bookings, admin)
```

Routes never contain rules; services throw `AppError(status, message)` and one error middleware turns that into JSON.

## API

| Method & path | Who | Notes |
|---|---|---|
| `POST /api/auth/register` | anyone | `{name,email,password}` → always role `user` |
| `POST /api/auth/login` | anyone | → `{token,user}` |
| `GET /api/auth/me` | logged in | current user |
| `GET /api/events`, `GET /api/events/:id` | logged in | includes `availableSeats` |
| `POST/PUT/DELETE /api/events[/:id]` | **admin** | |
| `POST /api/events/:id/bookings` | logged in | `{quantity}` |
| `GET /api/bookings` | logged in | your bookings only |
| `DELETE /api/bookings/:id` | owner | cancels (soft: status → `cancelled`) |

## Business rules (all enforced in the service layer and covered by tests)

> ⚠️ **Assumptions:** these rules were chosen as a standard ticket-booking spec because the assessment text was not available while building. **Compare them with the actual assessment and adjust.** Each rule is a small, isolated test + service method, so changes are cheap.

- **Auth:** email unique (case-insensitive), password ≥ 8 chars and stored as a bcrypt hash, anyone can self-register only as `user`; admins come from `ADMIN_EMAIL`/`ADMIN_PASSWORD` or the seed script. Login errors never reveal whether an email exists.
- **Events:** title/venue required, date must be in the future, price ≥ 0 (0 = free), capacity a whole number ≥ 1.
- **Booking:** 1–10 whole tickets per booking; cannot exceed available seats (409); cannot book an event that already started; seat check + insert run in one SQLite transaction (no overselling).
- **Cancellation:** only the owner (others get 404); not twice; not after the event started; cancelling frees the seats.
- **Admin guards:** capacity cannot drop below seats already booked; an event with confirmed bookings cannot be deleted.

## TDD workflow

Every rule was built as **Red → Green → Refactor** and committed separately (`test:` → `feat:` → `refactor:`). Run `git log --oneline --reverse` to see the history. Each commit ends with a `Co-authored-by` trailer for the AI pair.

## My AI Usage

> ✏️ **Edit this section in your own words before submitting. It must be true to what you actually did.**

- **Tool:** Claude (Anthropic) via the Claude chat app, used as a pair-programming partner.
- **What I asked it to do:** scaffold the project, and write failing tests first, then minimal implementations, then refactors, following strict Red-Green-Refactor. The prompts are saved in [`prompts/`](prompts/).
- **What the AI produced:** the initial project structure, the tests, the service/route/middleware code and the React UI.
- **What I did myself:** *(fill in: e.g. reviewed every file, ran the tests, checked the rules against the assessment, changed X, took the screenshots)*
- **Things I verified or corrected:** *(fill in; one real example from this build: the AI first installed TypeScript 7, which `ts-jest` doesn't support, so the first "failing" test failed for the wrong reason. The history was redone with TypeScript 5 so the Red step fails for the right reason.)*
- **Attribution:** AI-assisted commits carry a `Co-authored-by: Claude <noreply@anthropic.com>` trailer.

## Screenshots

Add yours to `docs/screenshots/` and link them here: login, events list, sold-out state, my bookings, admin page.
