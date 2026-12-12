# EventPass — Event Ticket Booking System

A full-stack Event Ticket Booking System built following **Test-Driven Development (TDD)** principles, clean layered architecture, and modern web tooling.

## Overview

EventPass enables users to discover upcoming events, search and filter by multiple criteria, book tickets with real-time seat inventory updates, and manage or cancel bookings. Administrators have a dedicated studio to create, update, and delete events, as well as replenish seat availability.

### Tech Stack

- **Backend:** Node.js (ESM), Express 5, JWT (`jsonwebtoken`), password hashing (`bcryptjs`)
- **Database:** File-backed SQLite via Node's built-in `node:sqlite` (`DatabaseSync`) with foreign keys & WAL mode enabled
- **Testing:** Vitest, Supertest, V8 coverage (`@vitest/coverage-v8`)
- **Frontend:** React 19, Vite, Tailwind CSS v4, Lucide Icons

---

## Project Structure

```text
event-ticket-booking/
├── backend/
│   ├── src/
│   │   ├── config/          # Environment configuration
│   │   ├── controllers/     # Thin HTTP request/response handlers
│   │   ├── db/              # SQLite schema initialization & demo/admin seeder
│   │   ├── middleware/      # JWT authentication, admin role guard, error handler
│   │   ├── repositories/    # SQL queries & atomic transaction boundaries
│   │   ├── routes/          # Express route definitions
│   │   ├── services/        # Business rules & input validation
│   │   ├── utils/           # Shared validation helpers
│   │   ├── app.js           # Express application factory (injectable dependencies)
│   │   └── server.js        # Server entrypoint
│   └── tests/               # Integration tests (using temp-file SQLite DBs)
├── frontend/
│   └── src/
│       ├── api/             # Fetch API client with JWT token injection
│       ├── components/      # Navbar, SearchFilters, EventCard, Book & Admin modals
│       ├── context/         # AuthContext (session persistence)
│       └── pages/           # AuthPage, DashboardPage, MyBookingsPage, AdminPage
├── prompts/                 # Place raw exported AI chat history files here
├── TEST_REPORT.md           # Automated test suite & coverage report
└── README.md
```

---

## Local Setup & Running

### Prerequisites

- **Node.js** v22+ or v24+ (uses built-in `node:sqlite`)
- **npm** v10+

### 1. Install Dependencies

```bash
cd backend
npm install

cd ../frontend
npm install
```

### 2. Configure Backend Environment (Optional)

By default, the backend runs on port `5000`, uses `./data/events.db` for SQLite storage, and allows CORS from `http://localhost:5173`. To customize these values:

```bash
cd backend
cp .env.example .env
```

### 3. Run the Backend API

```bash
cd backend
npm run dev
```

On startup, the backend automatically creates the SQLite database file, initializes tables, and seeds default demo accounts and sample upcoming events if the database is empty:

- **Admin account:** `admin@eventbook.com` / `Admin@123`
- **User account:** `user@eventbook.com` / `User@123`

### 4. Run the Frontend Application

In a separate terminal:

```bash
cd frontend
npm run dev
```

Open [http://localhost:5173](http://localhost:5173) in your browser. Vite proxies `/api/*` requests directly to `http://localhost:5000`.

### 5. Run Tests & Coverage

```bash
cd backend
npm test
npm run test:coverage
```

---

## API Endpoints

### Authentication (`/api/auth`)
- `POST /api/auth/register` — Register a new user account and receive a JWT
- `POST /api/auth/login` — Authenticate and receive a JWT
- `GET /api/auth/me` — Fetch the authenticated user's profile (Protected)

### Events (`/api/events` — Protected)
- `GET /api/events` — List all upcoming events ordered chronologically
- `GET /api/events/search` — Search/filter by `q`, `name`, `venue`, `category`, `startDate`, `endDate`, `minPrice`, `maxPrice`
- `POST /api/events` — Create a new event *(Admin only)*
- `PUT /api/events/:id` — Update event details *(Admin only)*
- `DELETE /api/events/:id` — Delete an event *(Admin only)*
- `POST /api/events/:id/add-seats` — Add seats to an event *(Admin only)*

### Bookings (Protected)
- `POST /api/events/:id/book` — Book tickets (`{ "tickets": 2 }`), atomically decrementing available seats
- `GET /api/bookings/me` — View the logged-in user's bookings
- `POST /api/bookings/:id/cancel` — Cancel a confirmed booking owned by the user before the event starts and restore seats

---

## Business Rules Enforced

1. **Unique Event Code:** Case-insensitive uniqueness enforced across event creation and updates (`409 Conflict`).
2. **Valid Ticket Count:** Must be a whole integer `>= 1` and `<= seatsAvailable`; invalid requests do not alter seat counts.
3. **No Past Bookings:** Events whose date/time has already passed cannot be booked.
4. **Price Snapshot:** Bookings record `totalPrice` at the moment of booking so later price changes do not affect existing bookings.
5. **Cancellation Guards:** Only the booking owner can cancel, only before the event starts, and a booking cannot be cancelled twice.

---

## Screenshots

*(Start both servers and open `http://localhost:5173` to capture and add screenshots to `docs/screenshots/` if needed for submission.)*

---

## My AI Usage

### AI Tools Used
- **Google Antigravity (Gemini):** Used as an interactive coding and TDD pairing assistant throughout project design, test authoring, backend/frontend implementation, and documentation.

### How I Used AI
- **Architecture & Planning:** Structured the codebase into clean repository, service, controller, and route layers following SOLID principles, and selected a file-backed `node:sqlite` + Express + React/Tailwind stack for zero-friction local setup.
- **TDD Workflow (Red-Green-Refactor):** Authored integration test suites (`tests/auth.test.js`, `tests/events.test.js`, `tests/bookings.test.js`) first, verified failing test runs, implemented each slice to pass, and refactored shared controller validation helpers.
- **Frontend Implementation:** Built responsive Tailwind CSS v4 components (`SearchFilters`, `EventCard`, `BookModal`, `EventFormModal`, `AddSeatsModal`) and state management (`AuthContext`) wired to the REST API.
- **Documentation & Verification:** Generated API references, setup instructions, and automated test coverage summaries.

### Reflection on AI Impact
Using an AI assistant accelerated boilerplate creation and allowed me to focus carefully on edge cases—such as atomic SQLite transactions for seat reservation/restoration, route ordering (`/events/search` before `/events/:id`), price snapshots on booking records, and role-based authorization boundaries. Maintaining strict Red-Green-Refactor commits ensured every AI-assisted implementation was verified by tests before moving forward.
