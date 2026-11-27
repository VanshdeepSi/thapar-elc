# ELC Summer Internship Portal Architecture

Based on the ELC Portal Development Handbook (November 2026, MLSC × ELC, Thapar Institute of Engineering & Technology). The handbook is not stored in this repository.

---

## 1. System Overview

The system consists of a single repository organized into clear workspaces:

```
elc/
├── frontend/             # Single-Page Application (React 19, TypeScript, React Router 7, Vite 7)
│   ├── src/              # Application pages, components, hooks, shared styles
│   ├── public/           # Static assets, fonts, icons, _redirects, _headers
│   └── tests/e2e/        # Playwright end-to-end integration test suites
│
├── backend/              # Serverless API Worker (TypeScript, Cloudflare Workers & Node.js)
│   ├── src/              # Route handlers, OpenAPI 3.1 generator, Swagger UI server
│   ├── wrangler.json     # Cloudflare Worker configuration and the local `dev` environment
│   └── package.json      # Workspace definition & TypeScript configuration
│
├── database/             # Relational SQL Schemas & Database Management
│   ├── schema.sql        # Table definitions, constraints, indices & foreign keys
│   ├── seed.sql          # Test and staging seed data
│   ├── local-setup.sh    # Starts the local Postgres container
│   ├── deploy-setup.sh   # Applies the schema to the production Postgres database
│   └── README.md         # Local & Deployed database configuration guide
│
├── docs/                 # Engineering documentation and specifications
│   ├── architecture.md   # Overall architecture and data flows
│   ├── api.md            # REST API endpoints, OpenAPI & Swagger documentation
│   ├── database.md       # Database schema and data dictionary
│   └── site-wireframes.md# UI wireframes and user journey maps
│
├── .github/workflows/    # CI/CD Workflows
│   ├── ci.yml            # Security, formatting, typecheck & build; E2E tests on main
│   ├── deploy-pages.yml  # Automatic frontend deployment to Cloudflare Pages
│   └── deploy-worker.yml # Automatic backend deployment to Cloudflare Workers
│
├── scripts/              # Maintenance and compatibility shims
├── package.json          # Root npm workspace orchestrator
└── README.md             # Repository entry point and quick start guide
```

---

## 2. Core Workflows (From Development Handbook)

1. **Cycle Creation**: Admins initialize the summer internship cycle with deadlines.
2. **Project Proposals**: Faculty submit proposals (up to 10 seats per project). Lead mentor can co-mentor other projects.
3. **Approval & Funding**: Admins approve projects; projects appear on the live directory with real-time seat counters.
4. **Pre-Screening & Slot Booking**: Students complete faculty pre-screening forms and book an interview slot (online or offline).
5. **Offer Issuance**: Lead mentor issues offers. **Offers strictly expire after 24 hours**.
6. **Student Enrolment**: Student accepts offer within 24 hours $\rightarrow$ automatically enrolled in 1 project $\rightarrow$ all other applications are closed $\rightarrow$ seat counter decrements.
7. **Submissions**: Student team submits PPT, poster, and video link. Individual student submits final internship report.
8. **Certification & Verification**: Mentor shortlists candidates $\rightarrow$ Admin confirms in bulk $\rightarrow$ QR code and unique certificate generated. Anyone can verify authenticity publicly without login.

---

## 3. What is implemented

| Workflow                        | State                                                                       |
| ------------------------------- | --------------------------------------------------------------------------- |
| Cycle creation                  | Portal (Records → Cycles) and API                                           |
| Openings and admin approval     | Portal (Openings) and API; approved openings are served by `/api/projects`  |
| Applications, screening, slots  | Portal for students and mentors                                             |
| Offer issuance (24-hour expiry) | Portal and API                                                              |
| Deliverables                    | Portal (Dashboard → Pipeline); stored as https links, no file upload        |
| Certification and verification  | Lead mentor or admin certifies; registry, CSV and public `/verify/<number>` |
| Attendance, timetable, meetings | Portal (Dashboard → Attendance, Schedule)                                   |
| Teams and events                | Portal (Programme)                                                          |
| Doubt desk, facilities, chat    | Portal (Support)                                                            |
| Directories and profiles        | Portal (People)                                                             |
| Notifications                   | Not built                                                                   |

The backend is organised as the original route files (`auth`, `faculty`, `admin`, `student`,
`projects`, `certificates`) plus one module per portal area in `backend/src/routes/portal/`
(`pipeline`, `attendance`, `programme`, `support`, `people`). Each module exports its routes;
`index.ts` mounts them and the OpenAPI document lists them.

## 4. Request path and security

1. The browser calls the Worker with the `__Host-elc_session` cookie on HTTPS (`Secure`, `HttpOnly`, `SameSite=Strict`). Local HTTP uses `elc_session`.
2. `backend/src/index.ts` rejects state-changing requests from origins outside `PORTAL_ORIGIN`,
   matches the route, loads the user for the session and checks the route's allowed roles.
3. Handlers validate input, then run parameterised SQL through the Turso or PostgreSQL adapter.
4. Seat changes run in a transaction that locks the project row, so offers and acceptances for
   the same project cannot overfill it.

Offer expiry is enforced when offers are read or answered (`routes/offers.ts`), not by a
scheduled job. Administrative actions are appended to `audit_logs`.
