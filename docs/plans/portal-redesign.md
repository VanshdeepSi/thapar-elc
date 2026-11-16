# Portal redesign: a standalone, data-first application

Status: complete. The "Working alongside other agents" section records how the six modules
were built in parallel; it is not a standing rule.

The first portal build rendered inside the public site and explained itself in prose. The owner
rejected that. The signed-in portal is now its own application with its own dock, and it shows
data only. The working model follows the centre's existing demo portal
(`https://elc-portal.pages.dev/dashboard`); its tabs, data fields and flow were captured to
`/tmp/elcref/<Admin|Sharad|Abhinav>/*.txt` (admin, faculty, student) with screenshots beside them.
Use those dumps for **what data and actions exist**. Do not reproduce their layout, wording,
component shapes or visual style: design every screen from the kit described here.

## Working model

1. A mentor posts an **opening** (project, fellowship, hackathon or event) in the active cycle.
   An admin approves it, returns it or rejects it. Approved openings are listed for students.
2. A student **applies** (stage 1). The mentor screens, then sends an offer that expires in
   24 hours; accepting it enrols the student and takes a seat.
3. An enrolled student submits **deliverables** (stage 2): poster, report and repository links.
4. The lead mentor or an admin **certifies** the student. That issues a certificate number,
   which appears in the cohort registry and can be verified publicly.
5. Around that: lab attendance, a weekly timetable and review meetings; teams and events;
   a doubt desk, facility bookings and messages; student and faculty directories.

## Information architecture

Dock sections and their pages (`frontend/src/pages/portal/components/PortalLayout.tsx`):

| Section   | Pages (route)                                                                                         |
| --------- | ----------------------------------------------------------------------------------------------------- |
| Dashboard | `/portal/dashboard` with views `?tab=pipeline` (default), `attendance`, `schedule`, `cohort`          |
| Openings  | `/portal/openings`, `/portal/openings/:id`, `/portal/openings/new`, `/:id/edit`, `/openings/review`   |
| People    | `/portal/students`, `/portal/students/:id`, `/portal/faculty`, `/portal/faculty/:id`, `/portal/roles` |
| Programme | `/portal/teams`, `/portal/events`                                                                     |
| Support   | `/portal/doubts`, `/portal/facilities`, `/portal/community`                                           |
| Records   | `/portal/certificates`, `/portal/cycles`, `/portal/audit`; public `/verify/:number`                   |

Every route and placeholder page already exists. Pages adapt to the signed-in role; the API
enforces every rule.

## Design rules (non-negotiable)

- **Data only.** No introductions, taglines, helper paragraphs, marketing copy or explanatory
  notices. Allowed text: headings, column headers, labels, values, counts, validation and error
  messages, and short empty states ("No applicants."). Headings are plain nouns.
- **Kit only.** Build from `components/PortalShell.tsx`: `PortalShell` (page), `Section`, `Tabs`
  with `useTab`, `Stats`, `TableWrap` + `.portal-table`, `StatusBadge`, `Notice`, `Loadable`,
  `Dialog`, `useAction` + `ActionMessage`, and the formatters. Classes are in `portal.css`
  (`portal-toolbar`, `portal-chips`, `portal-card`, `portal-grid`, `portal-facts`, `portal-form`,
  `portal-form-row`, `portal-fieldset`, `portal-checks`, `portal-button` with `is-primary`,
  `is-small`, `is-quiet`, `is-danger`, `portal-empty`, `.field`). Read both files first.
- Prefer tables for records. Use cards only where a record has no natural columns.
- Create and edit forms open in `Dialog` unless the form is a page of its own (the opening editor).
- A status is always a text label (`StatusBadge`); colour only reinforces it.
- Filters and in-page views live in the URL (`useTab`, `useSearchParams`).
- Every list has loading, empty and failure states (`Loadable`). Each row's buttons name their
  subject with `aria-label` ("Certify Asha Rao").
- Show the server's message when it refuses an action (`useAction`), then reload.
- No new dependencies. No emoji. Keyboard reachable, no horizontal overflow down to 280 px.
- TypeScript strict, no `any`, no casts to silence errors. Prettier: no semicolons, single
  quotes, trailing commas, 100 columns.

## Backend conventions

- A module is `backend/src/routes/portal/<module>.ts` exporting `routes: Route[]` built with
  `route(method, path, roles, handler, { summary, tag })` from `http.ts`. `index.ts` already
  mounts every module and the OpenAPI docs are generated from `summary`. Role constants:
  `ANYONE`, `MENTOR`, `ADMIN`, `STUDENT`. Finer rules (owner, lead mentor) are checked in the
  handler from `ctx.user`.
- Handlers return plain data (wrapped as `{ success, data }`) or throw `HttpError(status, msg)`.
  `401` not signed in, `403` wrong role, `404` missing or not yours, `409` wrong state.
- Validate every input with the helpers in `http.ts` (`text`, `integer`, `oneOf`, `date`,
  `stringList`, `thaparEmail`, `readBody`). Links must be `https://`. Use parameterised SQL only.
- Use `ctx.db.tx` with `FOR UPDATE` for anything that counts seats or capacity.
- Call `audit(ctx, action, entityType, entityId, details)` for admin and certification actions.
- Never return private student fields (`cgpa`, `roll_number`, `phone`, `hostel`, `email`) from
  a public route, or to another student.
- Read `routes/faculty.ts` and `routes/admin.ts` for the house style before writing.

## Database

Tables for every module already exist in `database/schema.sql` (see the "Portal modules" block).
Do not edit `schema.sql`. If a module needs an extra column or index, put idempotent SQL in
`database/schema.d/<module>.sql`. Development records go in `database/seeds/<module>.sql`
(idempotent, `ON CONFLICT DO NOTHING`), using only the fictional seeded accounts
(`usr_dev_admin`, `usr_dev_faculty1`, `usr_dev_faculty2`, `usr_dev_student1`–`4`) and the seeded
cycle `cyc_dev` and project `prj_dev_approved`. Apply with `node database/setup.mjs --seed`
(never `--reset`: other agents share the database).

Seed content may reuse the reference's neutral structure (facility names and equipment, team
names and domains, timetable shape). Do not copy its achievement claims, prize money, patents,
named students, CGPAs or resumes: none of that is traceable, and the repository forbids
invented claims.

## Working alongside other agents

Six modules are being built at the same time in this working tree.

- **Edit only the files your module owns** (listed below). Never edit: `portal.css`,
  `components/PortalShell.tsx`, `components/PortalLayout.tsx`, `dashboard/DashboardPage.tsx`,
  `app/App.tsx`, `utils/api.ts`, `hooks/*`, `backend/src/index.ts`, `http.ts`, `db.ts`,
  `session.ts`, `openapi.ts`, `database/schema.sql`, `database/seed.sql`,
  `tests/e2e/portal-helpers.ts`, `playwright.config.ts`, any `package.json`, or the docs.
  If you need a change there, finish without it and say exactly what you need in your report.
- Module-specific styles go in `<module>/<module>.css`, imported by your pages, every selector
  prefixed with your module name. Module-specific types live in your own files.
- Dev servers are already running and hot-reload: the site on `http://localhost:5173` and the
  API on `http://localhost:8787`. Do not start, stop or restart them, do not set `CI=1`, and do
  not run `git` commands that change the tree (no stash, checkout, reset, commit).
- Check your work with:
  - `npx prettier --write <your files>`
  - `npm run typecheck` (errors in files you do not own belong to another agent: ignore them,
    but your own files must be clean)
  - `npm run test:e2e -- tests/e2e/portal-<module>.spec.ts --output=test-results/<module>`
- Write `frontend/tests/e2e/portal-<module>.spec.ts` using `portal-helpers.ts`. Create the
  records each test needs with unique names; never depend on another test's leftovers or on
  exact global counts. Cover, for each feature: the main flow in the browser, the refusals
  through the API (wrong role, not the owner, wrong state, invalid input), and one
  `expectResponsiveAndAccessible` sweep of your pages. No fixed sleeps, no weakened assertions.
- The first-version pages and tests are archived in `/tmp/elc-legacy/` for reuse of logic.

Finish by reporting: what you built, the exact test command output (pass/fail counts), anything
unverified, and any change you need in a shared file.

## Modules

### openings — owns `pages/portal/openings/*`, `backend/src/routes/{faculty,student,projects}.ts`, and the project functions in `routes/admin.ts` (`listProjects`, `projectDetail`, `reviewProject`, `exportProjects`; leave the cycle, user and audit functions alone)

- Add `kind`, `reward`, `applicationDeadline` to openings (create, edit, read, public list).
  Applying is refused after `application_deadline`.
- `OpeningsPage`: table of approved openings with search, department and kind filters in the
  URL. Mentors get a "Mine" view including their drafts and statuses. Students see whether they
  have applied.
- `OpeningPage`: facts; for the lead mentor: submit, withdraw, edit, delete; for mentors of an
  approved opening: applicants (screen, decline, offer, withdraw offer), interview slots; for
  admins: the same data read-only plus the review form when it awaits review; for students:
  apply (answers, optional slot), their application status, accept or decline an offer.
  Include `<ProjectMessages projectId>` from `support/ProjectMessages` for mentors, admins and
  enrolled students.
- `OpeningEditor`: the create/edit form. `OpeningsReview`: the admin queue with status filter.
- Tests must carry over the first version's coverage: role refusals, draft privacy, the proposal
  lifecycle, seat limits, 24-hour offer expiry (`/tmp/elc-legacy/portal.spec.ts`).

### pipeline — owns `dashboard/PipelineTab.tsx`, `dashboard/CohortTab.tsx`, `pages/portal/records/*`, `pages/verify/*`, `backend/src/routes/portal/pipeline.ts`, `backend/src/routes/certificates.ts`

- `GET /api/pipeline`: one row per application the caller may see (student: own; mentor: their
  openings; admin: all) with opening, applicant, mentor, stage 1 status, deliverables and
  certificate. `PUT /api/pipeline/:enquiryId/deliverables` (the enrolled student only).
  `POST /api/pipeline/:enquiryId/certify` (lead mentor or admin; needs an enrolled student with
  poster and report; issues a unique `ELC-<year>-<random>` number; idempotent refusal if already
  certified). `POST /api/certificates/:id/revoke` (admin, with reason).
  `GET /api/cohort` and `/api/cohort.csv` (staff): enrolled students with branch, opening,
  number, mentor, certificate. `GET /api/certificates` (student: own; staff: all).
- `PipelineTab`: the stage table. Students can accept or decline a pending offer here
  (`POST /api/student/offers/:id/respond`) and edit deliverables; staff can certify.
- `CohortTab` and `CertificatesPage`: registry tables with search and CSV export.
- Public `VerifyPage` (`/verify`, `/verify/:number`, inside the public site layout, so it may use
  the public site's `PageFrame`): enter or follow a number, see holder name, opening, issue date
  or "not found / revoked". Never show private fields.

### attendance — owns `dashboard/AttendanceTab.tsx`, `dashboard/ScheduleTab.tsx`, other new files under `pages/portal/dashboard/` prefixed `Attendance`/`Schedule`/`Meeting`, `backend/src/routes/portal/attendance.ts`

- Lab sessions: mentors (for students enrolled on their openings) and admins log date, hours,
  present/absent, notes; one entry per student, opening and date. Students see their own log.
  `AttendanceTab`: totals (hours, sessions, attendance rate) and the log table with filters.
- Timetable: admins manage weekly blocks for the active cycle; everyone sees the week.
- Meetings: `POST /api/meetings { facultyId | studentId, scheduledAt, agenda, projectId? }`.
  A student must give `facultyId`; a mentor gives `studentId`. Participants and admins can mark
  completed or cancel. `ScheduleTab`: the week's blocks, then the caller's meetings.

### programme — owns `pages/portal/programme/*`, `backend/src/routes/portal/programme.ts`

- Teams: admins create and edit (code, name, domain, description, lead mentor, seats). Students
  apply once per team; the lead mentor or an admin accepts (takes a seat, never above the total)
  or rejects. Table of teams with seats filled, applicants count; applicants in a dialog.
- Events: staff create and edit (title, kind, date, times, location, mentor). Anyone registers
  or cancels their registration; staff see the roster. Filter upcoming, today, past in the URL.

### support — owns `pages/portal/support/*`, `backend/src/routes/portal/support.ts`

- Doubt desk: students file a doubt (category, title, body, optional opening). Staff resolve
  with a written answer. Students see their own and every resolved doubt; staff see all.
  Filters: all, open, resolved.
- Facilities: admins manage facilities. Anyone books a date and time range with a purpose;
  overlapping confirmed bookings for the same facility are refused with 409. The booker or an
  admin can release. Facilities table and bookings ledger.
- Messages: a general channel (`CommunityPage`) and one thread per opening
  (`ProjectMessages({ projectId })`, used by the openings module), restricted to that opening's
  mentors, enrolled students and admins. Newest last, 500 characters, reload on send.

### people — owns `pages/portal/people/*`, `backend/src/routes/portal/people.ts`

- Students directory (staff only): name, roll no., department, year, CGPA, opening, certificate;
  search and department filter. Student profile: the student themself and staff can view; the
  student edits department, roll no., year, bio, skills, resume/GitHub/LinkedIn links; only an
  admin edits CGPA. Another student gets 403.
- Faculty directory (everyone): name, designation, department, openings count. Faculty profile:
  their approved openings; they edit their own designation, department and bio; a student can
  request a meeting through `POST /api/meetings` (attendance module).
- `RolesPage`, `CyclesPage`, `AuditPage`: rebuild from `/tmp/elc-legacy/admin/Admin{People,Cycles,Audit}.tsx`
  on the new kit using the existing `/api/admin/users`, `/api/admin/cycles`, `/api/admin/audit`
  endpoints (do not change those handlers).
