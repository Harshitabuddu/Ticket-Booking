# Test Report

Generated: 2026-12-12 10:50 UTC

## Backend (Jest + Supertest, real SQLite file)
```
PASS tests/integration/errors.test.ts
  error handling
    ✓ returns 400 (not 500) for malformed JSON bodies (32 ms)
    ✓ returns 404 JSON for unknown routes (7 ms)

PASS tests/integration/bookings.test.ts
  booking endpoints
    ✓ POST /api/events/:id/bookings creates a booking (201) and reduces availableSeats (64 ms)
    ✓ requires authentication (401) (26 ms)
    ✓ returns 409 when the event is sold out, 400 for a bad quantity, 404 for a missing event (38 ms)
    ✓ GET /api/bookings returns only the caller's bookings (32 ms)
    ✓ DELETE /api/bookings/:id cancels your own booking and frees seats (32 ms)
    ✓ DELETE on someone else's booking returns 404 (37 ms)
    ✓ admin cannot delete an event that has bookings (409) (25 ms)

PASS tests/integration/events.test.ts
  /api/events
    ✓ admin can create an event (201) (32 ms)
    ✓ a normal user cannot create an event (403) (16 ms)
    ✓ anonymous requests are rejected (401) (19 ms)
    ✓ returns 400 for invalid event data (19 ms)
    ✓ any logged-in user can list and fetch events (22 ms)
    ✓ returns 404 for a missing event and 400 for a non-numeric id (17 ms)
    ✓ admin can update (200) but a user cannot (403) (33 ms)
    ✓ admin can delete (204) but a user cannot (403) (27 ms)

PASS tests/integration/auth.me.test.ts
  GET /api/auth/me (authentication middleware)
    ✓ returns the current user for a valid token (36 ms)
    ✓ returns 401 without a token (14 ms)
    ✓ returns 401 for a malformed token (10 ms)
    ✓ returns 401 for a token signed with a different secret (18 ms)

PASS tests/integration/auth.login.test.ts
  POST /api/auth/login
    ✓ returns 200 with token and user for valid credentials (24 ms)
    ✓ returns 401 for bad credentials (9 ms)

PASS tests/integration/health.test.ts
  GET /health
    ✓ returns 200 and { status: "ok" } (7 ms)

PASS tests/integration/auth.register.test.ts
  POST /api/auth/register
    ✓ returns 201 with the new user (no password) (31 ms)
    ✓ ignores a client-supplied role: nobody can self-register as admin (7 ms)
    ✓ returns 400 with an error message for invalid input (5 ms)
    ✓ returns 409 for a duplicate email (7 ms)

PASS tests/unit/bookingService.book.test.ts
  BookingService.book
    ✓ creates a confirmed booking with the total price (18 ms)
    ✓ reduces availableSeats on the event (15 ms)
    ✓ allows booking exactly the remaining seats, then rejects further bookings (409) (9 ms)
    ✓ rejects booking more tickets than are available (409) and leaves seats untouched (5 ms)
    ✓ rejects quantity 0 with 400 (1 to 10 whole tickets) (7 ms)
    ✓ rejects quantity -1 with 400 (1 to 10 whole tickets) (5 ms)
    ✓ rejects quantity 11 with 400 (1 to 10 whole tickets) (5 ms)
    ✓ rejects quantity 1.5 with 400 (1 to 10 whole tickets) (5 ms)
    ✓ rejects quantity "2" with 400 (1 to 10 whole tickets) (5 ms)
    ✓ returns 404 for an unknown event (5 ms)
    ✓ rejects booking an event that has already happened (400) (5 ms)

PASS tests/unit/bookingService.cancel.test.ts
  BookingService cancel/list and event guards
    ✓ cancelling marks the booking cancelled and frees the seats (35 ms)
    ✓ freed seats can be booked again (9 ms)
    ✓ cannot cancel someone else's booking (404, existence not leaked) (9 ms)
    ✓ returns 404 for an unknown booking (7 ms)
    ✓ cancelling twice returns 409 (9 ms)
    ✓ cannot cancel once the event has started (400) (9 ms)
    ✓ lists only the user's own bookings, newest first, with the event title (9 ms)
    ✓ prevents lowering capacity below the seats already booked (409) (16 ms)
    ✓ prevents deleting an event that has confirmed bookings (409), but allows it after cancellation (8 ms)

PASS tests/unit/authService.login.test.ts
  AuthService.login and ensureAdmin
    ✓ returns a signed JWT carrying the user id and role, plus the public user (18 ms)
    ✓ is case-insensitive on email (7 ms)
    ✓ rejects a wrong password with 401 (16 ms)
    ✓ rejects an unknown email with the same 401 (no user enumeration) (7 ms)
    ✓ ensureAdmin creates an admin who can log in, and is idempotent (9 ms)

PASS tests/unit/eventService.test.ts
  EventService create/list/get
    ✓ creates an event (6 ms)
    ✓ rejects empty title with 400 (4 ms)
    ✓ rejects empty venue with 400 (2 ms)
    ✓ rejects unparseable date with 400 (3 ms)
    ✓ rejects date in the past with 400 (3 ms)
    ✓ rejects negative price with 400 (3 ms)
    ✓ rejects non-numeric price with 400 (4 ms)
    ✓ rejects zero capacity with 400 (3 ms)
    ✓ rejects fractional capacity with 400 (2 ms)
    ✓ allows a free event (price 0) (3 ms)
    ✓ lists events soonest first (4 ms)
    ✓ gets one event by id, or 404 (4 ms)

PASS tests/unit/authService.register.test.ts
  AuthService.register
    ✓ creates a user with role "user" and no password in the result (30 ms)
    ✓ stores a hashed password, never the plain one (5 ms)
    ✓ treats emails case-insensitively when rejecting duplicates (409) (5 ms)
    ✓ rejects missing name with 400 (3 ms)
    ✓ rejects invalid email with 400 (3 ms)
    ✓ rejects short password with 400 (3 ms)

PASS tests/unit/eventService.update.test.ts
  EventService update/delete
    ✓ updates only the supplied fields (7 ms)
    ✓ applies the same validation rules on update (6 ms)
    ✓ returns 404 when updating or deleting a missing event (5 ms)
    ✓ deletes an event (4 ms)

PASS tests/unit/authMiddleware.test.ts
  requireRole
    ✓ passes (no error) when the user has an allowed role (1 ms)
    ✓ returns 403 when the role is not allowed
    ✓ returns 401 when nobody is authenticated

--------------------|---------|----------|---------|---------|-------------------
File                | % Stmts | % Branch | % Funcs | % Lines | Uncovered Line #s 
--------------------|---------|----------|---------|---------|-------------------
All files           |   98.68 |    88.67 |     100 |      99 |                   
 src                |     100 |      100 |     100 |     100 |                   
  app.ts            |     100 |      100 |     100 |     100 |                   
  db.ts             |     100 |      100 |     100 |     100 |                   
  errors.ts         |     100 |      100 |     100 |     100 |                   
 src/middleware     |    93.1 |    92.85 |     100 |    92.3 |                   
  auth.ts           |     100 |      100 |     100 |     100 |                   
  errorHandler.ts   |      75 |       75 |     100 |      75 | 13-14             
 src/routes         |     100 |    66.66 |     100 |     100 |                   
  authRoutes.ts     |     100 |       50 |     100 |     100 | 9-15              
  bookingRoutes.ts  |     100 |      100 |     100 |     100 |                   
  eventRoutes.ts    |     100 |       75 |     100 |     100 | 24-28             
 src/services       |   99.13 |    91.25 |     100 |     100 |                   
  authService.ts    |    97.5 |    82.75 |     100 |     100 | 19-32,47,77       
  bookingService.ts |     100 |      100 |     100 |     100 |                   
  eventService.ts   |     100 |    93.93 |     100 |     100 | 75-76             
--------------------|---------|----------|---------|---------|-------------------
Test Suites: 14 passed, 14 total
Tests:       78 passed, 78 total
Snapshots:   0 total
Time:        8.396 s
Ran all test suites.
```

## Frontend (Vitest + Testing Library)
```

 RUN  v5.1.2 /home/claude/ticket-booking/frontend

 ✓ src/components/EventCard.test.tsx > shows event details and seats left 60ms
 ✓ src/components/EventCard.test.tsx > shows "Free" for a zero price 6ms
 ✓ src/components/EventCard.test.tsx > books the chosen quantity 104ms
 ✓ src/components/EventCard.test.tsx > is disabled and says "Sold out" when no seats remain 4ms
 ✓ src/components/EventCard.test.tsx > offers at most 10 tickets, or fewer if fewer seats remain 17ms
 ✓ src/api.test.ts > sends the stored JWT as a Bearer token 2ms
 ✓ src/api.test.ts > sends JSON bodies with a content-type header 0ms
 ✓ src/api.test.ts > throws an ApiError carrying the server message and status 2ms

 Test Files  2 passed (2)
      Tests  8 passed (8)
   Start at  10:50:44
   Duration  1.94s (environment 65%, setup 13%, tests 12%, import 5%, worker 4%, transform 1%)

    Isolate  2 workers spawned · ~644ms startup each (spawn + environment, per file)
             at least ~644ms faster with isolate: false — reuses workers across files instead of one per file

```
