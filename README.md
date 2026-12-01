# EventHive API

EventHive is a TypeScript, Express 5 and PostgreSQL API for community event discovery, organizer event management, seat-aware ticket booking, and booking cancellation. It uses `pg` with parameterized SQL, bcrypt password hashing, JWT authentication, and database constraints.

## Project links

- **Live deployment:** https://eventhive-backend-ashy.vercel.app/
- **Interview video:**

Question 1:JWT Authentication Flow

Video Recording Link: https://drive.google.com/file/d/1cpN-yYGjqyXINFF7JsNtfBtB1xJ1PZw3/view?usp=sharing

Question 2: Role-Based Authorization

Video Recording Link: https://drive.google.com/file/d/1HNKKm_OT2I5lHmOhNKRx-SIes37oYzLg/view?usp=sharing


## Requirements

- Node.js 22 or newer
- PostgreSQL (Neon)

## Local setup

1. Install dependencies with `npm install`.
2. Add your PostgreSQL or Neon connection string to `DATABASE_URL` in `.env`.
3. Set `JWT_SECRET`, `JWT_EXPIRES_IN`, and `PORT` in `.env`.
4. Start the development server with `npm run dev`. The app creates the required tables and indexes on startup.

Build and start the compiled server with `npm run build` followed by `npm start`. The default port is `5000`; the health endpoint is `GET /`.

### Environment variables

```dotenv
DATABASE_URL=db_url
JWT_SECRET=replace-with-a-long-random-secret
JWT_EXPIRES_IN=7d
PORT=5000
```

`DATABASE_URL` and `JWT_SECRET` are required. `JWT_EXPIRES_IN` defaults to `7d`, and `PORT` defaults to `3000`. The PostgreSQL pool uses TLS for Neon.

## API

All API endpoints are prefixed with `/api/v1`. JSON request bodies are required for the signup, login, event create/update, and booking create operations. Successful responses use `{ "success": true, "message": "...", "data": ... }`. Errors use `{ "success": false, "message": "..." }`; validation errors also include an `errors` array of `{ "field", "message" }` objects.

For protected endpoints, send either `Authorization: Bearer <JWT>` or `Authorization: <JWT>`. JWT payloads contain `id` and `role`. Missing or invalid tokens return 401; valid tokens without the required role or ownership return 403.

| Method | Path | Access | Request / behavior | Success |
|---|---|---|---|---|
| POST | `/api/v1/auth/signup` | Public | `{ "name", "email", "password", "role?" }`; role is `attendee` or `organizer`, default `attendee`. | 201, registered user (no password) |
| POST | `/api/v1/auth/login` | Public | `{ "email", "password" }` | 200, `{ token, user }`; invalid credentials return 401 with the same message |
| POST | `/api/v1/events` | Organizer | `{ "title", "description", "category", "date", "location", "total_seats", "price" }`; organizer is taken from JWT. | 201, created event; available seats start at total seats |
| GET | `/api/v1/events` | Public | Optional `?search=...`; case-insensitive partial title/description match. Results are newest first. | 200, event array (empty array when none match) |
| GET | `/api/v1/events/:id` | Public | Event ID path parameter. | 200, event including organizer `{ id, name, email }`; 400 invalid ID, 404 missing event |
| PATCH | `/api/v1/events/:id` | Owning organizer | Any nonempty subset of `title`, `description`, `category`, `date`, `location`, `total_seats`, `price`. | 200, updated event. Reducing total seats below confirmed tickets returns 400; available seats are recalculated when total seats changes. |
| DELETE | `/api/v1/events/:id` | Owning organizer | Event ID path parameter. | 200, `data: null`; 400 if confirmed bookings exist. Cancelled bookings cascade with event deletion. |
| POST | `/api/v1/bookings` | Authenticated attendee or organizer | `{ "event_id", "tickets_booked" }` | 201, confirmed booking. Own-event booking is 403; past event or insufficient seats is 400; unknown event is 404. |
| GET | `/api/v1/bookings` | Authenticated user | No body. Returns only the caller's bookings, newest first. | 200, booking array with nested event summary |
| PATCH | `/api/v1/bookings/:id/cancel` | Booking owner | No body. | 200, cancelled booking; unknown booking 404, not owner 403, already cancelled 409, event already started 400. Seats are restored. |

Event and booking changes that affect seat inventory run in database transactions. Existing booking totals are retained when an event's price changes. All user-supplied SQL values are parameterized.

## Repository layout

- `src/modules/auth/`, `src/modules/event/`, `src/modules/booking/` — feature routes, controllers, and services
- `src/config/env.ts` — validated environment configuration
- `src/middleware/` — authentication, role checks, and centralized error responses
- `src/config/db.ts` — PostgreSQL connection pool
- `database/schema.sql` — database tables, constraints, and indexes


## Video Submission

Question 1:JWT Authentication Flow

Video Recording Link: https://drive.google.com/file/d/1cpN-yYGjqyXINFF7JsNtfBtB1xJ1PZw3/view?usp=sharing

Question 2: Role-Based Authorization

Video Recording Link: https://drive.google.com/file/d/1HNKKm_OT2I5lHmOhNKRx-SIes37oYzLg/view?usp=sharing
