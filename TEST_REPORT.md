# Test Report — Event Ticket Booking System

**Test Runner:** Vitest v3.2.7 + Supertest + V8 Coverage  
**Database Mode:** Isolated temporary file-backed SQLite (`node:sqlite` `DatabaseSync`) per test case  
**Command:** `npm run test:coverage` (inside `backend/`)

## Summary

- **Test Files:** 3 passed (3)
- **Tests:** 26 passed (26)
- **Failures:** 0
- **Overall Coverage (all `src/*.js` excluding `server.js`):** 83.97% Statements / 95.77% Functions / 83.97% Lines
  - `src/routes/`: 100%
  - `src/repositories/`: 95.89%
  - `src/controllers/`: 93.93%
  - `src/services/`: 91.64%
  - `src/app.js`: 98.14%

---

## Test Suites

### 1. Authentication API (`backend/tests/auth.test.js`) — 9/9 Passed
- Registers a new user and returns a JWT token without leaking `password_hash`
- Rejects duplicate email registration (case-insensitive) with `409 Conflict`
- Rejects missing name, invalid email, or short password (`< 6` chars) with `400 Bad Request`
- Logs in an existing user and returns a valid JWT token
- Rejects invalid password or unknown email with `401 Unauthorized`
- Rejects missing email or password with `400 Bad Request`
- Rejects requests to `GET /api/auth/me` without a Bearer token with `401 Unauthorized`
- Rejects invalid or tampered JWT tokens with `401 Unauthorized`
- Returns the authenticated user profile when given a valid token

### 2. Events API (`backend/tests/events.test.js`) — 9/9 Passed
- Creates an event when requested by an admin (`201 Created`)
- Rejects unauthenticated requests (`401`) and regular non-admin users (`403`)
- Rejects duplicate event codes (case-insensitive) with `409 Conflict`
- Rejects negative/decimal seats, negative price, or invalid dates with `400 Bad Request`
- Lists only upcoming events (`GET /api/events`) ordered chronologically
- Searches and filters events (`GET /api/events/search`) by `name`, `venue`, `category`, date range, and price range
- Updates event details for admin while enforcing unique `eventCode` across other events
- Adds seats (`POST /api/events/:id/add-seats`) for admin and rejects invalid counts or non-admins
- Deletes an event (`DELETE /api/events/:id`) for admin and returns `404` on repeat deletion

### 3. Bookings API (`backend/tests/bookings.test.js`) — 8/8 Passed
- Books tickets, computes `totalPrice`, stores `confirmed` status + `bookedAt`, and reduces `seatsAvailable`
- Preserves booking `totalPrice` snapshot even if the event `ticketPrice` changes later
- Rejects invalid ticket counts (`0`, `-2`, `1.5`, `"2"`, `> seatsAvailable`) with `400` without altering `seatsAvailable`
- Rejects booking a past event with `400`
- Returns only the logged-in user's bookings with event details (`GET /api/bookings/me`)
- Cancels a confirmed booking, restores `seatsAvailable`, and rejects cancelling twice (`400`)
- Prevents another user from cancelling someone else's booking (`403 Forbidden`)
- Prevents cancelling a booking after the event has started (`400`)

---

## Coverage Breakdown

```text
-------------------|---------|----------|---------|---------|-------------------
File               | % Stmts | % Branch | % Funcs | % Lines | Uncovered Line #s 
-------------------|---------|----------|---------|---------|-------------------
All files          |   83.97 |    79.04 |   95.77 |   83.97 |                   
 src               |   98.14 |      100 |     100 |   98.14 |                   
  app.js           |   98.14 |      100 |     100 |   98.14 | 37                
 src/config        |       0 |        0 |       0 |       0 |                   
  env.js           |       0 |        0 |       0 |       0 | 1-18              
 src/controllers   |   93.93 |    73.52 |     100 |   93.93 |                   
 src/db            |   41.88 |    42.85 |      75 |   41.88 |                   
  database.js      |   87.91 |       50 |     100 |   87.91 | 14-15,19-20,93-99 
  seed.js          |       0 |        0 |       0 |       0 | 1-106             
 src/middleware    |   84.81 |    77.77 |      80 |   84.81 |                   
 src/repositories  |   95.89 |     82.5 |     100 |   95.89 |                   
 src/routes        |     100 |      100 |     100 |     100 |                   
 src/services      |   91.64 |    82.69 |     100 |   91.64 |                   
 src/utils         |   86.66 |       50 |     100 |   86.66 |                   
-------------------|---------|----------|---------|---------|-------------------
```
