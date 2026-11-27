# ELC Portal Backend (Cloudflare Worker & Node.js)

Backend API service for the **Experiential Learning Centre (ELC) Summer Internship Portal**, designed in accordance with the ELC Portal Development Handbook. A TypeScript Cloudflare Worker backed by Turso in production, with PostgreSQL support for local development.

---

## Architecture and File Structure

```
backend/
├── src/
│   ├── index.ts              # Route table, role checks, CORS and origin checks
│   ├── db.ts                 # One Postgres connection per request, transactions
│   ├── http.ts               # Errors, input validation helpers, audit logging
│   ├── session.ts            # Session cookies, Google ID token verification, sign-in
│   ├── openapi.ts            # OpenAPI 3.1 specification
│   ├── swagger-ui.ts         # Embedded Swagger UI
│   ├── types.ts              # Environment bindings and shared types
│   └── routes/
│       ├── auth.ts           # Google and development sign-in, sign-out
│       ├── faculty.ts        # Proposals, slots, applicants, offers
│       ├── admin.ts          # Cycles, proposal review, people, audit log, CSV export
│       ├── student.ts        # Applications and offer responses
│       ├── offers.ts         # 24-hour offer expiry
│       ├── projects.ts       # Public directory of approved projects
│       ├── certificates.ts   # Public certificate verification
│       ├── contact.ts        # Contact form validation
│       └── health.ts         # Service and database health
├── package.json
├── tsconfig.json
├── wrangler.json             # Production vars and the local `dev` environment
└── README.md
```

---

## API Documentation & Health

- **Production Custom Domain**: `https://elc-backend.mlsctiet.com`
- **Interactive Swagger UI**: [`/docs`](https://elc-backend.mlsctiet.com/docs)
- **Raw OpenAPI 3.1 JSON**: [`/openapi.json`](https://elc-backend.mlsctiet.com/openapi.json)
- **Health Check**: [`/health`](https://elc-backend.mlsctiet.com/health)

### Health Check Response Schema

```json
{
  "success": true,
  "data": {
    "status": "ok",
    "service": "elc-backend-worker",
    "version": "1.0.0",
    "environment": "development",
    "database": "connected",
    "docsUrl": "/docs"
  },
  "timestamp": "2026-11-14T01:15:30.000Z"
}
```

---

## Local Development

From the repository root:

```sh
npm run db:start        # Postgres container
npm run db:reset:local  # schema and development records
npm run dev:backend     # http://localhost:8787
```

`wrangler dev --env dev` uses the `dev` environment in `wrangler.json`: the local database, the
`http://localhost:5173` origin and `DEV_LOGIN=true`. The development sign-in also checks the request hostname is loopback and the development database has its seed marker.

## Configuration

| Name               | Where                  | Purpose                                                        |
| ------------------ | ---------------------- | -------------------------------------------------------------- |
| `DATABASE_URL`     | `wrangler secret put`  | Postgres connection string (Neon pooled URL)                   |
| `GOOGLE_CLIENT_ID` | `wrangler.json` `vars` | Google OAuth web client ID used to verify sign-in tokens       |
| `ADMIN_EMAILS`     | `wrangler.json` `vars` | Comma-separated `@thapar.edu` addresses that are always admins |
| `PORTAL_ORIGIN`    | `wrangler.json` `vars` | Comma-separated site origins allowed to call the API           |
| `DEV_LOGIN`        | `dev` environment only | Enables sign-in on loopback for a seeded development database  |

Without either a Turso or PostgreSQL database configured, the API answers 503 for data routes and `/health` reports
`not_configured`. Without `GOOGLE_CLIENT_ID` Google sign-in answers 503.

---

## Deployment to Cloudflare Workers

Deploy directly using Wrangler:

```sh
npm run deploy
```

Or trigger automatic deployment via GitHub Actions on push to `main` using `.github/workflows/deploy-worker.yml`.
