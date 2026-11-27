# ELC portal

React, TypeScript and Vite frontend, Cloudflare Worker API and Turso database for the
Experiential Learning Centre at TIET, Patiala.

The API also supports PostgreSQL for container-based local development.
See [database/README.md](database/README.md) for Turso setup and local demo configuration.

Canonical repository: [MicrosoftStudentChapter/elc](https://github.com/MicrosoftStudentChapter/elc).
Use [DESIGN.md](DESIGN.md) for UI conventions, [AGENTS.md](AGENTS.md) for development and testing
instructions, and [PLANNER.md](PLANNER.md) for planning and maintaining changes.

```sh
npm ci
npm run db:start          # local Postgres container (docker or podman)
npm run db:reset:local    # schema + development records
npm run dev:backend       # API on http://localhost:8787
npm run dev               # site on http://localhost:5173
npm run build
npm run format:check
npm run test:e2e
```

Run these commands from the repository root. npm workspaces forwards the application commands to `frontend/`; dependencies and the lockfile are managed at the root. Use Node.js 22.12+ for Vite and Wrangler. For a first-time browser test setup, run `npx playwright install chromium`.

Installed dependencies live in the root `node_modules/`. Vite also stores its frontend cache there, under `node_modules/.vite/elc-frontend/`. These generated files are ignored by Git. npm may create a nested dependency folder in future if workspace packages require conflicting versions.

## Repository structure

```text
frontend/
  src/
    app/                 Application routes
    pages/
      home/              Homepage, hero styles and homepage-only components
      about/             About page and styles
      activities/        Activity directory, detail page, styles and components
      people/            Faculty directory and individual profiles
      projects/          Project directory, case studies and showcase
      infrastructure/    Makerspaces and facilities
      publications/      Project poster collection
      news/              Milestone archive
      contact/           Enquiries and campus details
      auth/              Google sign-in page
      portal/            Signed-in application: shell and kit in components/, one folder per module
      verify/            Public certificate check
      not-found/         Missing-route page
    components/
      layout/            Shared dock, footer, page frames and error boundary
      cards/             Reusable faculty and project cards
      media/             Image viewer and hardware illustrations
      ui/                Shared motion, source notes and link controls
    data/                Centre content, activity records and faculty records
    hooks/               Shared React hooks
    utils/               Shared utilities
    styles/              Global styles and shared page themes
  public/                Local images, fonts and favicon
  tests/e2e/             Playwright browser tests
  index.html             Vite entry document
  package.json           Frontend dependencies and commands
  vite.config.ts
  tsconfig.json
  playwright.config.ts
backend/                 Cloudflare Worker & Node API service
  src/                   API route handlers, OpenAPI 3.1 generator, Swagger UI server
  package.json           Backend dependencies and commands
  tsconfig.json          TypeScript compiler configuration
  wrangler.json          Cloudflare Worker configuration (production vars and the `dev` environment)
database/                Relational database schemas and migration scripts
  schema.sql             PostgreSQL table definitions & indices (idempotent)
  schema.d/              Additive schema owned by one portal module each
  seed.sql               Development and test records only
  seeds/                 Development records per portal module
  setup.mjs              Applies the schema (and optionally the seed) to DATABASE_URL
  local-setup.sh         Starts the local Postgres container
  deploy-setup.sh        Applies the schema to the production database
  README.md              Local and deployed database guide
docs/                    Engineering guides, architecture, API and wireframes
.github/workflows/       CI/CD automation workflows (CI, Pages deploy, Worker deploy)
scripts/                 Asset maintenance scripts and compatibility shims
.node-version            Node.js version specification (22.12.0)
.nvmrc                   Node.js version alias (22)
package.json             Workspace commands and repository formatting
package-lock.json        Single dependency lockfile
wrangler.json            Cloudflare Pages configuration
```

Keep components used by only one page inside that page's `components/` folder. Put components used across pages in `frontend/src/components/`. Content shared by pages belongs in `frontend/src/data/`. Page-specific styles live beside the page; shared themes remain in `frontend/src/styles/` and their import order in `frontend/src/main.tsx` preserves the existing CSS cascade.

Build output goes to `frontend/dist/` (mirrored to `dist/`); browser artifacts go to `frontend/test-results/`. Both are ignored by Git. To pass arguments through the root commands, use `npm run dev -- --port 5174` or `npm run test:e2e -- tests/e2e/centre-pages.spec.ts`. The repository houses both the frontend web app (`frontend/`), the Cloudflare Worker API backend (`backend/`), and the relational database definitions (`database/`).

## Shared design system

All public pages use warm paper (`#faf9f6`), navy (`#163354`), red annotations, fine rules and restrained motion. Source Serif 4 supplies editorial headings; IBM Plex Sans handles body copy; IBM Plex Mono is used for labels. Fonts and photographs are hosted locally. `frontend/src/styles/editorial.css` coordinates the shared pages, with `SectionMasthead` providing the common opening. Page-specific styles retain the engineering illustrations on Home, Activities and About.

The floating glass dock puts Activities immediately after Home on desktop, and keeps Activities and Sign in directly accessible beside the compact menu. Cards use real links and visible keyboard focus. Reduced-motion preferences suppress decorative transforms. All routes share navigation, footer, page titles and descriptions.

## Pages and interactions

- **Home**: harmonic canvas scene, THAR-EV inspection, rocket launch/reset and pause controls; original photo viewers, discipline tabs and linked projects. The scene pauses offscreen or when the tab is hidden. The project CTA targets the project collection.
- **Activities**: 26 documented activities; URL-backed search, semester, department and hardware filters; semester, department and matrix views; trajectory navigation; a modal preview that traps focus, disables background interaction and restores the opener. Opening a full activity preserves filters without retaining the preview parameter.
- **About**: learning stages, participating departments and interactive studio floorplan.
- **People**: leadership cards, searchable faculty directory, discipline shortcuts and individual profiles with documented project links and share controls.
- **Projects**: manually controlled feature showcase, category/search filters and six reloadable case studies with original images and mentor credits.
- **Infrastructure**: capacity overview and a keyboard-operable studio explorer, linking tools and workspaces to relevant activities and projects.
- **Publications**: original project poster reader, methodology and team credits. The page clearly distinguishes student records from a research bibliography.
- **News**: documented 2021–2025 milestone archive, with shareable year filters and links to the corresponding case studies.
- **Contact**: enquiry topic selection prefills the subject of real leadership email links; faculty profile links and campus directions remain available.
- **Sign in**: Google sign-in restricted to `@thapar.edu` accounts. `/register` redirects to `/signin`; there are no passwords.
- **Portal** (`/portal`, signed-in): a separate application with its own dock; it never shows the public header or footer and shows data only. Sections:
  - **Dashboard**: stage pipeline (application → deliverables → certificate), attendance and lab hours, weekly timetable and review meetings, and the cohort registry (staff).
  - **Openings**: mentors post projects, fellowships, hackathons and events; admins approve, return or reject them; students apply; mentors screen applicants, run interview slots and send 24-hour offers.
  - **People**: student directory and profiles (staff), faculty directory and profiles, roles (admin).
  - **Programme**: year-round teams with applications and seats; events with registration and rosters.
  - **Support**: doubt desk, facility bookings, a community channel and a message thread per opening.
  - **Records**: certificates, cycles and the audit log (admin). Certificates are checked publicly at `/verify/<number>`.

## Delivery and operational limits

Routes load independently to avoid downloading every page upfront. A loading state and route error boundary provide recovery if a page chunk cannot load. Route-specific metadata is refreshed during navigation, and missing/account pages have `noindex` metadata. Cloudflare Pages serves `frontend/dist` using its built-in SPA fallback. `VITE_API_URL` overrides the API origin at build time and updates the browser content security policy.

### Portal accounts

Sign-in uses Google Identity Services. The Worker verifies the ID token against Google's keys and requires both the Workspace domain (`hd`) and the address to be `thapar.edu`. The Worker binds a verified address to its Google account ID on first use. It stores a hash of the random session token and sets an HTTPS-only, host-only, `HttpOnly`, `SameSite=Strict` cookie. Sessions expire after eight hours at most, with an idle window of five to ten minutes. A role change requires a fresh sign-in. Roles are never inferred from an email address: addresses in `ADMIN_EMAILS` are admins, centre administrators grant faculty access through the admin accounts API (`POST /api/admin/users` for a new account or `PUT /api/admin/users/{id}` for an existing one), and every other Thapar account is a student. Every faculty and admin endpoint checks the role on the server.

Production sign-in needs three things that are not in the repository:

1. A Turso database. Set `TURSO_DATABASE_URL` in `backend/wrangler.json`, store a database-specific token with `npx wrangler secret put TURSO_AUTH_TOKEN` in `backend/`, and apply the schema with `npm run db:setup:turso` using those two environment variables. The Worker never uses the account management API key. PostgreSQL remains supported through `DATABASE_URL` when Turso is not configured.
2. A Google OAuth web client ID with `https://elc.mlsctiet.com` as an authorised JavaScript origin, set as `GOOGLE_CLIENT_ID` in `backend/wrangler.json`.
3. The administrators' addresses, comma-separated, as `ADMIN_EMAILS` in `backend/wrangler.json`.

Until these are set the sign-in page says that sign-in is not switched on. The session cookie is same-site, so sign-in works on `elc.mlsctiet.com` (API on `elc-backend.mlsctiet.com`) but not on the `pages.dev` preview hosts. Local passwordless sign-in requires a loopback host, `ENVIRONMENT=development`, `DEV_LOGIN=true` and a database opted in by the development seed. Run the schema and seed against a development database to enable it after upgrading. The production schema leaves that opt-in empty.

The Worker sends `private, no-store` on API responses and accepts sign-in and cookie-authenticated writes only from an explicit `PORTAL_ORIGIN`. Production uses Cloudflare rate-limit bindings: per client IP at a Cloudflare location, Google sign-in allows 600 requests per minute (campus networks share a few addresses) and public certificate checks allow 60; each signed-in account may make 120 writes per minute. Every sign-in is recorded in the audit log.

An application can include a PDF résumé up to 3 MiB. Staff fetch private applicant contact details when opening a review. Each résumé download checks the opening and application together and records the reviewer in the audit log. Deliverables are HTTPS links. Email notifications are not implemented.

Metadata is client-rendered; server rendering or prerendering would be needed for route-specific previews in crawlers that do not run JavaScript. Dates, capacity, affiliations and project claims follow the supplied/public source records and should be approved by the centre before institutional launch. News is explicitly an archive rather than a current announcements feed.

## Content and assets

Logo artwork, focus domains and leadership details come from the [public ELC portal](https://elc-portal.pages.dev/). History, academic integration, facilities, the design process and project descriptions come from the supplied ELCWebsite.docx. Project photographs and student posters are extracted directly from that document, not generated or replaced with stock imagery. Student-team, faculty-mentored and faculty-led work are labelled separately; inclusion means documented in the supplied brief, not independently certified. Mentor credits are shown only when provided by the source. The activity catalogue uses the same brief and includes Computer Science, Chemical Engineering, Electronics & Communication and Electronics & Instrumentation. Two records placed ambiguously between department headings are omitted rather than assigned an unverified department. Centre photographs are the Thapar images used on that page (`p3.jpg`, `p7.jpg`, `p9.jpg`, `p2.jpg`, `p4.jpg`, `p6.jpg`), downloaded from `https://www.thapar.edu/upload/images/`. The original photograph content was inspected before writing descriptive alternative text; the older portal’s image captions are not reused because some do not match the photographed subject. Unverified numerical claims are omitted.

Project artwork provenance, including retained projects hidden from the homepage, using paths within the supplied DOCX archive:

| Displayed project               | Original media            | Evidence in the brief                                                                             |
| ------------------------------- | ------------------------- | ------------------------------------------------------------------------------------------------- |
| THAR-EV                         | `word/media/image5.jpeg`  | THAR-eV Project, November 2018–March 2023, interdisciplinary student team and mentor credits      |
| Outdoor autonomous vehicle      | `word/media/image8.png`   | Design and Fabrication of outdoor Autonomous Vehicle System, started January 2019, mentor credits |
| Materials-testing machines      | `word/media/image16.jpeg` | Development of Materials Testing Machines, ELC Summer Internship 2024                             |
| Autonomous self-balancing robot | `word/media/image17.png`  | Original project poster, ELC Summer Internship 2025                                               |
| Cyclone detection model         | `word/media/image14.png`  | Original project poster, ELC Summer Internship 2023                                               |
| Jee-1 mechanical ventilator     | `word/media/image10.jpeg` | Faculty-led project from CIBioD, PGIMER, June 2020–January 2021                                   |

The images preserve their original compositions. Photos and posters use WebP quality 90; the separate previews use a maximum dimension of 640px at quality 85. Original-size artwork remains available in the viewer. The brief’s Google Drive activity folders require sign-in and were not used. The supplied document itself is not published.

`frontend/public/images/elc-logo.png` is the unmodified source logo. The dock uses the original antialiased ELC letter panels. Earlier antialiased logo assets and the `scripts/enhance-logo.py` regeneration script remain available independently of the web build. Engineering illustrations use inline SVG and canvas. Photographs and portraits are stored locally as WebP. Fraunces, Instrument Sans and JetBrains Mono (public site) and Inter and IBM Plex Mono (portal) are self-hosted, with their SIL Open Font License notices and a note on the Fraunces modification in `frontend/public/fonts/`.

## Verification

Playwright covers sign-in restrictions, the portal shell for each role, and every portal module (main flow in the browser, refusals through the API, responsive and accessibility sweeps), plus responsive routes, images, WCAG checks, dock order and interactions, faculty/project filtering, image viewers, studio keyboard controls, archive filters, enquiry links, activity modal focus/return behavior, metadata transitions and the absence of password forms. The portal suite runs the real API against the configured database. Screenshots are saved under `frontend/test-results/` for review. Set `PLAYWRIGHT_CHROMIUM_EXECUTABLE` to an installed Chromium binary when needed.

## Hosting

[GitHub repository](https://github.com/MicrosoftStudentChapter/elc) · [Cloudflare Pages](https://elc-portal.pages.dev) · [Custom domain](https://elc.mlsctiet.com)

### Cloudflare Pages

The repository is configured for direct deployment on Cloudflare Pages as well as automated deployment via GitHub Actions:

- **Build system**: Node.js 22 (pinned via `.node-version` as `22.12.0` and `.nvmrc` as `22`).
- **Framework preset**: Vite (or None).
- **Root directory**: `/` (repository root).
- **Build command**: `npm run build` (or `npm run pages:build`).
- **Build output directory**: `frontend/dist`.
- **SPA routing**: Cloudflare Pages serves the entry document on direct navigation. Leave the top-level `404.html` absent for this behaviour. `frontend/public/_redirects` is reserved for explicit redirect rules.
- **HTTP headers**: `frontend/public/_headers` configures security headers (`X-Frame-Options`, `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy`) and caching policies (immutable caching for hashed `/assets/*` and `/fonts/*`, and `no-cache`/revalidate for `/index.html` and routing metadata).
- **Project configuration**: `wrangler.json` specifies project name `elc-portal`, output directory `frontend/dist`, and compatibility date. Local preview can be run with `npm run pages:preview`.
- **CI/CD**: `.github/workflows/ci.yml` checks every branch push (and pull requests from forks): a Security job scans the git history for committed secrets with gitleaks and runs `npm audit --audit-level=high`, and a second job runs formatting, typecheck, build and the Turso SQL adapter test. The Playwright browser tests run as a third job only on pushes to `main` (or when the workflow is started by hand); run `npm run test:e2e` locally before merging. The Worker and Pages deploy workflows run only after this workflow passes on `main`, and deploy the commit it tested, when `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID` repository secrets are configured.
