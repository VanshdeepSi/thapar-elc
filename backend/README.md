# ELC Portal Backend (Cloudflare Worker & Node.js)

Backend API service for the **Experiential Learning Centre (ELC) Summer Internship Portal**, designed in accordance with the [ELC Portal Development Handbook](file:///home/bigboyaks/Downloads/ELC_Portal_Development_Handbook.pdf). Built with TypeScript for native Cloudflare Workers deployment, edge performance, and sub-millisecond cold starts.

---

## Architecture and File Structure

```
backend/
├── src/
│   ├── index.ts              # Worker fetch handler and API router
│   ├── openapi.ts            # OpenAPI 3.1.0 specification
│   ├── swagger-ui.ts         # Embedded interactive Swagger UI generator
│   ├── types.ts              # Domain interfaces and Cloudflare bindings
│   └── routes/
│       ├── admin.ts          # Administrative dashboard, limits & exceptions
│       ├── auth.ts           # @thapar.edu Google sign-in & role resolution
│       ├── certificates.ts   # Public QR verification (no private data leaked)
│       ├── contact.ts        # General inquiry and message ingestion
│       ├── health.ts         # System health, uptime & DB status
│       ├── offers.ts         # Mentor offers with 24-hour expiration
│       ├── projects.ts       # Live project directory with seat counters
│       └── slots.ts          # Pre-screening forms & interview slot booking
├── package.json              # Backend scripts and workspace configuration
├── tsconfig.json             # Modern ESNext / Bundler TypeScript configuration
├── wrangler.json             # Cloudflare Worker configuration & D1 bindings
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
    "uptimeSeconds": 12,
    "database": "connected",
    "docsUrl": "/docs"
  },
  "timestamp": "2026-11-14T01:15:30.000Z"
}
```

---

## Local Development

Run the backend locally using Cloudflare Wrangler:

```sh
cd backend
npm run dev
```

This starts a local development server on `http://localhost:8787` with local D1 database emulation and hot-reloading.

---

## Deployment to Cloudflare Workers

Deploy directly using Wrangler:

```sh
npm run deploy
```

Or trigger automatic deployment via GitHub Actions on push to `main` using `.github/workflows/deploy-worker.yml`.
