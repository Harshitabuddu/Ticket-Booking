# 🎟️ Event Ticket Booking System

Full-stack TDD kata: **Node.js + Express + TypeScript** API with **SQLite** (real file DB), **JWT** auth with `admin` / `user` roles, and a **React + Vite + Tailwind** frontend.

## Quick start

**Requirements:** Node.js **22.5 or newer** (22 LTS recommended). No C++ build tools needed: the backend uses `better-sqlite3` when it installs, and otherwise falls back automatically to Node's built-in `node:sqlite`. Either way it is a real SQLite database file.

The repo has two separate packages, so run each command **inside** `backend/` or `frontend/` (there is no `package.json` at the repo root).

```bash
# Terminal 1: backend (http://localhost:3000)
cd backend
npm install
npm run seed      # demo data: admin@example.com / adminpass123, user@example.com / password123
npm run dev

# Terminal 2: frontend (http://localhost:5173, proxies /api to the backend)
cd frontend
npm install
npm run dev
```

Optional environment variables (PowerShell: `$env:JWT_SECRET="change-me"`; bash: `JWT_SECRET=change-me`):

| Env var | Default | Purpose |
|---|---|---|
| `PORT` | `3000` | API port |
| `DB_FILE` | `ticket-booking.db` | SQLite file path |
| `JWT_SECRET` | dev-only value | **Set this in any real deployment** |
| `ADMIN_EMAIL` / `ADMIN_PASSWORD` | unset | If both set, an admin is created on startup |

## Running tests

```bash
cd backend  && npm test            # Jest + Supertest (real SQLite file per test)
cd backend  && npm run test:node-sqlite   # same suite on the built-in node:sqlite driver
cd frontend && npm test            # Vitest + Testing Library
./scripts/test-report.sh           # regenerates docs/TEST_REPORT.md (with coverage)
```

Latest run: **backend 116 passed, frontend 16 passed, ~99.2% backend line coverage.** Full output: [`docs/TEST_REPORT.md`](docs/TEST_REPORT.md).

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
| `GET /api/events` | logged in | **upcoming** events only |
| `GET /api/events/search` | logged in | query: `name`, `venue`, `category`, `dateFrom`, `dateTo`, `minPrice`, `maxPrice` (all optional, combined with AND, upcoming only) |
| `GET /api/events/:id` | logged in | any event, including past ones |
| `POST /api/events` | **admin** | `{code,name,venue,category,date,price,seatsAvailable}` |
| `PUT /api/events/:id` | **admin** | update details (seats change via add-seats and bookings) |
| `DELETE /api/events/:id` | **admin** | refused (409) while confirmed bookings exist |
| `POST /api/events/:id/add-seats` | **admin** | `{seats}` |
| `POST /api/events/:id/book` | logged in | `{tickets}` |
| `GET /api/bookings/me` | logged in | your bookings, newest first |
| `POST /api/bookings/:id/cancel` | owner | 403 for other users |

Errors are JSON: `{ "error": "clear message" }` with 400 (invalid input), 401/403 (auth), 404, or 409 (conflict, e.g. duplicate code, not enough seats, already cancelled).

## Business rules (from the assessment, each covered by tests)

- **Unique event code:** codes are trimmed and upper-cased, and a duplicate on create or update is rejected with 409 and a message naming the code.
- **Ticket count:** a whole number ≥ 1 and ≤ seats available, otherwise 400/409, and seats stay unchanged.
- **No past events:** booking an event whose date/time has passed is rejected.
- **Booking record:** user, event, tickets, ticket price *at booking time*, total price, booking date/time and status (`confirmed` / `cancelled`). Later price edits never change an existing booking.
- **Cancellation:** only the booking's owner (403 otherwise), only before the event starts, marks it `cancelled`, returns the tickets to seats available, and cannot happen twice.
- **Roles:** creating/updating/deleting events and adding seats are admin-only. Self-registration always creates a `user`; admins come from `ADMIN_EMAIL`/`ADMIN_PASSWORD` or the seed script.

Choices the assessment didn't specify: price must be ≥ 0 (0 = free); an event can be created with 0 seats; search and the event list show upcoming events only; deleting an event with confirmed bookings is refused.

## TDD workflow

Every rule was built as **Red → Green → Refactor** and committed separately (`test:` → `feat:` → `refactor:`). Run `git log --oneline --reverse` to read the story. Commits made with AI help end with a `Co-authored-by` trailer.

## My AI Usage

**Tool used:** Claude (Anthropic), in the Claude chat app. I did not use any other AI tool for this assessment.

**How I used it**
- I gave Claude my tech stack (Node.js, Express, TypeScript, SQLite, JWT, React, Vite, Tailwind) and asked it to build the project step by step with strict Red-Green-Refactor, keeping the business rules in a service layer.
- I could not attach the assessment at first, so Claude built the first version on an assumed spec. When I shared the real assessment, Claude reworked the project to match it, again test-first: the event model with a unique code, the search endpoint, add-seats, the price stored at booking time, the cancellation rules and the matching frontend.
- Claude wrote most of the code: the tests, the services, routes and middleware, the React pages, the seed script, the test report script and this README. It also made the commits, and each one has a `Co-authored-by: Claude` trailer.
- Claude captured the screenshots by running the app in a headless browser.
- I ran the project on my own Windows PC and used Claude to debug the problems I hit: running commands in the wrong folder, `better-sqlite3` failing to install on newer Node versions (fixed with a fallback to Node's built-in SQLite), and the server not starting on port 3000 (Claude found that its own `server.ts` was hiding the real startup error and fixed it).

**What was wrong or had to be corrected**
- Claude first installed TypeScript 7, which `ts-jest` does not support, so my first "failing" test failed for the wrong reason. The history was redone with TypeScript 5.
- Claude built the first version on assumptions that did not match the assessment, including an invented 10-tickets-per-booking limit and different field names. These were replaced after I provided the real requirements.
- Claude wrote a summary of my prompts into `prompts/`, which would not meet the assessment's rule that history must be unedited. It was removed, and `prompts/` holds my real chat export instead.
- On my PC I confirmed that the backend health check responds and that I can log in with the demo accounts.

**Reflection**
Using AI got me a full-stack project with 130+ automated tests in a single day, which I could not have done alone in that time. But the mistakes above (wrong requirements, wrong dependency version, an error message that hid the real problem) were only found by running the app and the tests, not by trusting the AI's output. The main lessons were to give the AI the complete requirements first, to run everything myself, and to read and understand the code well enough to explain it, since I will be asked about it in the interview.

## Screenshots

**Login**

![Login](docs/screenshots/01-login.png)

**Events list**

![Events](docs/screenshots/02-events-list.png)

**Search and filters**

![Search](docs/screenshots/03-search-filter.png)

**Booking success, and a sold-out event with a disabled Book button**

![Booking](docs/screenshots/04-booking-success-and-sold-out.png)

**My bookings (one cancelled)**

![Bookings](docs/screenshots/05-my-bookings.png)

**Admin: create, edit, delete, add seats**

![Admin](docs/screenshots/06-admin.png)

**Duplicate event code rejected**

![Duplicate code](docs/screenshots/07-admin-duplicate-code-error.png)
