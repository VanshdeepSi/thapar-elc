# Faculty and admin portal

Status: superseded by [portal-redesign.md](portal-redesign.md). The sign-in, session, role and
database decisions below still hold; the page structure and routes do not.

## Outcome and scope

- User-visible result: Thapar account holders sign in with Google; faculty propose and run
  internship projects; admins run cycles, review proposals and manage roles.
- Included routes/behaviours:
  - `/signin` (Google sign-in, `@thapar.edu` only), `/register` redirects to `/signin`.
  - `/portal` sends each role to its workspace.
  - `/portal/faculty`, `/portal/faculty/projects/new`, `/portal/faculty/projects/:id`,
    `/portal/faculty/projects/:id/edit`.
  - `/portal/admin` (overview, proposals, cycles, people, audit log) and
    `/portal/admin/proposals/:id`.
- Out of scope for this change: student-facing pages (the student API exists so the faculty flow
  can be exercised), deliverable submissions, certificates, email notifications.
- Acceptance criteria:
  - Only verified `@thapar.edu` Google accounts receive a session; other accounts are refused.
  - Roles are never inferred from an email pattern. Admins come from `ADMIN_EMAILS`, admins add
    faculty by email, every other Thapar account is a student.
  - Every faculty and admin endpoint enforces its role on the server; pages only hide controls.
  - Faculty can create, edit, delete, submit and withdraw proposals (1–10 seats, co-mentors,
    screening questions), then manage slots, applicants and 24-hour offers once approved.
  - Admins can create and activate cycles, approve, return or reject proposals with a note,
    add users and change roles, read the audit log and export projects as CSV.
  - Seat counters cannot go below zero or above the seat total under concurrent acceptance.
- Relevant existing work to preserve: public pages, dock order, existing Playwright suites.

## Decisions

| Decision               | Choice and reason                                                                                                                                                                   |
| ---------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Database               | Postgres on Neon (owner's choice: `psql` access and real transactions). Replaces the unbound D1 scaffold. The Worker connects with `pg` over TCP using a `DATABASE_URL` secret.     |
| Local database         | Postgres 17 container on port 54329 (`npm run db:start`), the same engine as production.                                                                                            |
| Sign-in                | Google Identity Services ID token, verified on the Worker against Google's keys, with `hd` and email domain both required to be `thapar.edu`. Already specified in `docs/api.md`.   |
| Sessions               | Random token in an `HttpOnly`, `SameSite=Lax` cookie; only its SHA-256 hash is stored, so sessions are revocable and roles are read fresh on every request.                         |
| Development sign-in    | `POST /api/auth/dev-login`, enabled only when `DEV_LOGIN=true` and never in production. Used by local work and Playwright.                                                          |
| Offer expiry           | `expires_at = sent_at + 24h`, enforced when offers are read or answered rather than by a scheduled job.                                                                             |
| Screening form storage | Columns on `projects` instead of a separate `screening_forms` table; one form per project made the join pure overhead.                                                              |
| UI references          | 21st.dev dashboard listings (stat strip, data table, card tabs) and React Bits Stepper for the proposal status track. Both are Tailwind/shadcn based, so only the patterns are used |
|                        | with ELC tokens and plain CSS; no code or dependency was copied.                                                                                                                    |

## Implementation steps

- [x] Inspect relevant source, design rules and tests.
- [x] Consult 21st.dev and reactbits.dev and record the reference.
- [x] Postgres schema, seed and setup scripts in `database/`.
- [x] Backend: database access, sessions, Google verification, role guards.
- [x] Backend: faculty, admin, student and public project routes; OpenAPI update.
- [x] Frontend: session provider, sign-in page, route guards, dock link.
- [x] Frontend: faculty workspace and admin workspace.
- [x] Playwright coverage for sign-in, roles, proposal lifecycle, offers and admin tasks.
- [x] Run final checks, review the diff, update README, AGENTS, DESIGN and docs.

## Verification evidence

| Check                         | Result  | Evidence or remaining issue                                                                                |
| ----------------------------- | ------- | ---------------------------------------------------------------------------------------------------------- |
| Formatting                    | Passed  | `npm run format:check`                                                                                     |
| TypeScript                    | Passed  | `npm run typecheck` (frontend and backend)                                                                 |
| Production build              | Passed  | `npm run build`; `wrangler deploy --dry-run` bundles the Worker                                            |
| Relevant browser suites       | Passed  | `portal.spec.ts`, 10 tests against the real API and Postgres                                               |
| Full browser suite            | Passed  | `CI=1 npm run test:e2e`, 72 tests, fresh servers and database                                              |
| Visual / keyboard review      | Partly  | Screenshots reviewed at 1440 and 390 px; axe at both; no overflow at 280 px. No manual keyboard-only pass. |
| Google sign-in against Google | Not run | Needs a real OAuth client ID. Only the rejection paths are tested.                                         |
| Neon connection               | Not run | Verified against local Postgres 17 only.                                                                   |

## Follow-up

- Needs from the repository owner before production sign-in works: a Neon project and its pooled
  connection string, a Google OAuth web client ID, and the list of admin emails.
