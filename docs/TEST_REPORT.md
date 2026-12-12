# Test Report

Generated: 2026-12-12 16:19 UTC

## Backend (Jest + Supertest, real SQLite file)
```
PASS tests/unit/bookingService.book.test.ts (5.799 s)
  BookingService.book
    ✓ creates a confirmed booking with the total price and booking time (36 ms)
    ✓ decreases seatsAvailable by the number of tickets (9 ms)
    ✓ allows booking exactly the remaining seats, then rejects further bookings (409) (20 ms)
    ✓ rejects more tickets than seats available (409) and leaves seats unchanged (23 ms)
    ✓ rejects tickets=0 with 400 (10 ms)
    ✓ rejects tickets=-1 with 400 (12 ms)
    ✓ rejects tickets=1.5 with 400 (11 ms)
    ✓ rejects tickets="2" with 400 (12 ms)
    ✓ rejects tickets=null with 400 (8 ms)
    ✓ has no upper limit per booking other than the seats available (10 ms)
    ✓ returns 404 for an unknown event (6 ms)
    ✓ rejects booking an event that has already started (400) (11 ms)

PASS tests/integration/bookings.test.ts
  booking endpoints
    ✓ POST /api/events/:id/book creates a booking (201) and decreases seatsAvailable (95 ms)
    ✓ requires authentication (401) (35 ms)
    ✓ returns 409 when sold out, 400 for bad tickets, 404 for a missing event (49 ms)
    ✓ GET /api/bookings/me returns only the caller's bookings (40 ms)
    ✓ POST /api/bookings/:id/cancel cancels your own booking and returns the seats (33 ms)
    ✓ cancelling someone else's booking is forbidden (403) (38 ms)
    ✓ admin cannot delete an event that has bookings (409) (47 ms)

PASS tests/integration/events.test.ts
  /api/events
    ✓ admin can create an event (201) (36 ms)
    ✓ a normal user cannot create an event (403) (24 ms)
    ✓ anonymous requests are rejected (401) (22 ms)
    ✓ returns 400 for invalid event data (22 ms)
    ✓ any logged-in user can list and fetch events (22 ms)
    ✓ returns 404 for a missing event and 400 for a non-numeric id (28 ms)
    ✓ admin can update (200) but a user cannot (403) (25 ms)
    ✓ admin can delete (204) but a user cannot (403) (32 ms)
  /api/events unique code
    ✓ returns 409 when creating or updating to a duplicate code (19 ms)
  GET /api/events/search
    ✓ filters events, is declared before /:id, requires login, and validates input (33 ms)
  POST /api/events/:id/add-seats
    ✓ admin adds seats (200); user gets 403; bad input 400; unknown event 404 (26 ms)

PASS tests/integration/auth.me.test.ts
  GET /api/auth/me (authentication middleware)
    ✓ returns the current user for a valid token (38 ms)
    ✓ returns 401 without a token (38 ms)
    ✓ returns 401 for a malformed token (16 ms)
    ✓ returns 401 for a token signed with a different secret (26 ms)

PASS tests/unit/bookingService.cancel.test.ts
  BookingService cancel/list and event delete guard
    ✓ cancelling marks the booking cancelled and returns the tickets to the seats available (30 ms)
    ✓ returned seats can be booked again (15 ms)
    ✓ refuses to cancel someone else's booking (403) and leaves it confirmed (11 ms)
    ✓ returns 404 for an unknown booking (10 ms)
    ✓ cannot be cancelled twice (409) and seats are not returned twice (11 ms)
    ✓ cannot cancel once the event has started (400) (20 ms)
    ✓ lists only the user's own bookings, newest first, with event name and date (16 ms)
    ✓ prevents deleting an event that has confirmed bookings (409), but allows it after cancellation (17 ms)

PASS tests/unit/bookingService.pricing.test.ts
  Booking price is fixed at booking time
    ✓ stores the ticket price and total at the time of booking (22 ms)
    ✓ keeps the booked price when the event price changes later (9 ms)

PASS tests/integration/auth.register.test.ts
  POST /api/auth/register
    ✓ returns 201 with the new user (no password) (30 ms)
    ✓ ignores a client-supplied role: nobody can self-register as admin (11 ms)
    ✓ returns 400 with an error message for invalid input (6 ms)
    ✓ returns 409 for a duplicate email (10 ms)

PASS tests/unit/eventService.addSeats.test.ts
  EventService.addSeats
    ✓ increases seatsAvailable by the given amount (8 ms)
    ✓ lets a sold-out event be booked again (25 ms)
    ✓ rejects seats=0 with 400 (7 ms)
    ✓ rejects seats=-5 with 400 (6 ms)
    ✓ rejects seats=1.5 with 400 (12 ms)
    ✓ rejects seats="10" with 400 (5 ms)
    ✓ rejects seats=undefined with 400 (4 ms)
    ✓ returns 404 for an unknown event (5 ms)

PASS tests/integration/auth.login.test.ts
  POST /api/auth/login
    ✓ returns 200 with token and user for valid credentials (46 ms)
    ✓ returns 401 for bad credentials (18 ms)

PASS tests/unit/eventService.search.test.ts
  EventService: upcoming list and search
    ✓ list() only returns upcoming events, but get() still finds a past one (8 ms)
    ✓ search with no filters returns all upcoming events, soonest first (5 ms)
    ✓ search never returns past events (5 ms)
    ✓ matches name and venue by case-insensitive partial text (5 ms)
    ✓ treats % and _ in text filters literally (5 ms)
    ✓ filters by category (case-insensitive, exact) (5 ms)
    ✓ filters by price range, inclusive (5 ms)
    ✓ filters by date range, inclusive, and a date-only "to" covers that whole day (4 ms)
    ✓ combines filters with AND (8 ms)
    ✓ rejects an invalid minPrice (cheap) with 400 (12 ms)
    ✓ rejects an invalid maxPrice (-5) with 400 (5 ms)
    ✓ rejects an invalid dateFrom (soon) with 400 (6 ms)
    ✓ rejects an invalid dateTo (31/12/2030) with 400 (5 ms)
    ✓ rejects a price range where min is above max, and a date range where from is after to (6 ms)

PASS tests/integration/errors.test.ts
  error handling
    ✓ returns 400 (not 500) for malformed JSON bodies (30 ms)
    ✓ returns 404 JSON for unknown routes (7 ms)

PASS tests/integration/health.test.ts
  GET /health
    ✓ returns 200 and { status: "ok" } (15 ms)

PASS tests/unit/eventService.test.ts
  EventService create/list/get
    ✓ creates an event with every required field (7 ms)
    ✓ normalises the event code (trimmed, upper-case) (5 ms)
    ✓ rejects empty name with 400 (6 ms)
    ✓ rejects empty venue with 400 (4 ms)
    ✓ rejects empty code with 400 (4 ms)
    ✓ rejects empty category with 400 (4 ms)
    ✓ rejects unparseable date with 400 (4 ms)
    ✓ rejects date in the past with 400 (4 ms)
    ✓ rejects negative price with 400 (3 ms)
    ✓ rejects non-numeric price with 400 (3 ms)
    ✓ rejects negative seats with 400 (3 ms)
    ✓ rejects fractional seats with 400 (4 ms)
    ✓ allows a free event (price 0) (4 ms)
    ✓ lists events soonest first (4 ms)
    ✓ gets one event by id, or 404 (4 ms)

PASS tests/unit/authService.login.test.ts
  AuthService.login and ensureAdmin
    ✓ returns a signed JWT carrying the user id and role, plus the public user (24 ms)
    ✓ is case-insensitive on email (9 ms)
    ✓ rejects a wrong password with 401 (7 ms)
    ✓ rejects an unknown email with the same 401 (no user enumeration) (7 ms)
    ✓ ensureAdmin creates an admin who can log in, and is idempotent (10 ms)

PASS tests/unit/authService.register.test.ts
  AuthService.register
    ✓ creates a user with role "user" and no password in the result (22 ms)
    ✓ stores a hashed password, never the plain one (6 ms)
    ✓ treats emails case-insensitively when rejecting duplicates (409) (6 ms)
    ✓ rejects missing name with 400 (4 ms)
    ✓ rejects invalid email with 400 (3 ms)
    ✓ rejects short password with 400 (3 ms)

PASS tests/unit/eventService.update.test.ts
  EventService update/delete
    ✓ updates only the supplied fields (19 ms)
    ✓ applies the same validation rules on update (7 ms)
    ✓ returns 404 when updating or deleting a missing event (4 ms)
    ✓ deletes an event (5 ms)

PASS tests/unit/eventService.code.test.ts
  EventService: unique event code
    ✓ rejects creating an event with an existing code (409, clear message) (9 ms)
    ✓ treats codes case-insensitively and ignores surrounding spaces (5 ms)
    ✓ rejects updating an event to another event's code (409) (6 ms)
    ✓ allows an update that keeps the event's own code (5 ms)

PASS tests/unit/authMiddleware.test.ts
  requireRole
    ✓ passes (no error) when the user has an allowed role (2 ms)
    ✓ returns 403 when the role is not allowed
    ✓ returns 401 when nobody is authenticated

--------------------|---------|----------|---------|---------|-------------------
File                | % Stmts | % Branch | % Funcs | % Lines | Uncovered Line #s 
--------------------|---------|----------|---------|---------|-------------------
All files           |   98.99 |    93.16 |     100 |    99.2 |                   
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
  eventRoutes.ts    |     100 |       75 |     100 |     100 | 27-31             
 src/services       |   99.44 |    95.55 |     100 |     100 |                   
  authService.ts    |    97.5 |    82.75 |     100 |     100 | 19-32,47,77       
  bookingService.ts |     100 |      100 |     100 |     100 |                   
  eventService.ts   |     100 |    98.85 |     100 |     100 | 153               
--------------------|---------|----------|---------|---------|-------------------
Test Suites: 18 passed, 18 total
Tests:       112 passed, 112 total
Snapshots:   0 total
Time:        11.991 s
Ran all test suites.
```

## Frontend (Vitest + Testing Library)
```

 RUN  v5.1.2 /home/claude/ticket-booking/frontend

 ✓ src/components/EventCard.test.tsx > shows event details, code, category and seats left 73ms
 ✓ src/components/EventCard.test.tsx > shows "Free" for a zero price 6ms
 ✓ src/components/EventCard.test.tsx > books the chosen number of tickets 120ms
 ✓ src/components/EventCard.test.tsx > disables Book and says "Sold out" when no seats remain 7ms
 ✓ src/components/EventCard.test.tsx > disables Book and says "Started" when the event has already started 5ms
 ✓ src/components/EventCard.test.tsx > disables Book for 0 tickets or more tickets than seats left 68ms
 ✓ src/api.test.ts > sends the stored JWT as a Bearer token 3ms
 ✓ src/api.test.ts > sends JSON bodies with a content-type header 1ms
 ✓ src/api.test.ts > throws an ApiError carrying the server message and status 2ms
 ✓ src/rules.test.ts > isStarted > is true when the event time has passed, false when it is still ahead 2ms
 ✓ src/rules.test.ts > canCancel > allows cancelling a confirmed booking for a future event 0ms
 ✓ src/rules.test.ts > canCancel > does not allow cancelling an already cancelled booking 0ms
 ✓ src/rules.test.ts > canCancel > does not allow cancelling once the event has started 0ms
 ✓ src/rules.test.ts > buildSearchQuery > keeps only filled-in filters and trims them 0ms
 ✓ src/rules.test.ts > buildSearchQuery > returns an empty string when nothing is filled in 0ms
 ✓ src/rules.test.ts > buildSearchQuery > URL-encodes values 0ms

 Test Files  3 passed (3)
      Tests  16 passed (16)
   Start at  16:19:48
   Duration  3.46s (environment 68%, setup 13%, tests 10%, import 4%, worker 4%, transform 1%)

Environment  jsdom was created 3 times · 2.08s total, 68% of tracked time
             create it once per worker with pool: 'vmThreads' (keeps per-file isolation) or isolate: false (shares it across files)
             learn more: https://vitest.dev/guide/improving-performance#test-environments

```
