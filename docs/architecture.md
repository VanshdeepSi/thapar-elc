# ELC Summer Internship Portal Architecture

Based on the [ELC Portal Development Handbook](file:///home/bigboyaks/Downloads/ELC_Portal_Development_Handbook.pdf) (November 2026, MLSC × ELC, Thapar Institute of Engineering & Technology).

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
│   ├── wrangler.json     # Cloudflare Worker configuration & D1 database bindings
│   └── package.json      # Workspace definition & TypeScript configuration
│
├── database/             # Relational SQL Schemas & Database Management
│   ├── schema.sql        # Table definitions, constraints, indices & foreign keys
│   ├── seed.sql          # Test and staging seed data
│   ├── local-setup.sh    # Script to initialize and migrate local D1 database
│   ├── deploy-setup.sh   # Script to deploy migrations to remote Cloudflare D1
│   └── README.md         # Local & Deployed database configuration guide
│
├── docs/                 # Engineering documentation and specifications
│   ├── architecture.md   # Overall architecture and data flows
│   ├── api.md            # REST API endpoints, OpenAPI & Swagger documentation
│   ├── database.md       # Database schema and data dictionary
│   └── site-wireframes.md# UI wireframes and user journey maps
│
├── .github/workflows/    # CI/CD Workflows
│   ├── ci.yml            # Linting, formatting, typechecking, build & E2E tests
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
