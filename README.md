# Event Ticket Booking System

A full-stack event ticket booking application built with strict Test-Driven Development (TDD). Users can browse upcoming events, book tickets, view their bookings, and cancel them. Admins can create, update, and delete events, and add seats.

## 🏗 Architecture

| Layer | Tech |
|---|---|
| Backend | Node.js + Express 5 (CommonJS) |
| Database | SQLite + Prisma ORM |
| Auth | JWT + bcryptjs |
| Testing | Jest + Supertest |
| Frontend | React 19 + Vite 8 + Tailwind CSS v4 |

```text
backend/
├── prisma/              # Schema + migrations + SQLite DB
├── src/
│   ├── app.js           # Express app (exported for tests)
│   ├── server.js        # Server entrypoint
│   ├── routes/          # auth, events, bookings
│   ├── controllers/     # HTTP handlers
│   ├── services/        # Business logic
│   ├── middleware/      # auth (JWT), error handler
│   └── utils/           # prisma client, jwt helpers
└── tests/               # Jest + Supertest integration tests

frontend/
└── src/
    ├── api.js           # Fetch wrapper for backend API
    ├── App.jsx          # Auth + view switcher
    ├── EventsPage.jsx   # Browse, search, book
    ├── MyBookings.jsx   # My bookings + cancel
    └── AdminPanel.jsx   # Event management (admin only)
    