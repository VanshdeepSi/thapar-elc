# ELC Portal Database Specification

The portal uses **PostgreSQL**: [Neon](https://neon.tech) in production and a local Postgres 17
container in development. The Worker connects with `pg` using the `DATABASE_URL` secret.
`database/schema.sql` is the source of truth and is safe to re-run.

---

## 1. Environments

- **Local development**: `npm run db:start` starts the container on `127.0.0.1:54329`
  (`postgres://elc:elc@127.0.0.1:54329/elc`). `npm run db:reset:local` rebuilds it with the seed.
- **Production**: a Neon project. Use the pooled connection string. Apply the schema with
  `DATABASE_URL=... npm run db:setup:remote`. Connect directly with `psql "$DATABASE_URL"`.

Module-owned additions live in `database/schema.d/` and `database/seeds/` and are applied by
`setup.mjs` after the main files. `database/seed.sql` holds fictional accounts for the development sign-in and must never be
applied to production; `setup.mjs` refuses `--seed` and `--reset` for non-local hosts.

---

## 2. Tables

| Table                             | Purpose and key rules                                                                                         |
| :-------------------------------- | :------------------------------------------------------------------------------------------------------------ |
| `users`                           | Students, faculty and admins. Lower-case `@thapar.edu` email, unique. `role` defaults to `student`.           |
| `sessions`                        | SHA-256 hash of each session cookie token, with expiry. Deleted on sign-out.                                  |
| `cycles`                          | Internship cycles with proposal and enrolment deadlines. A partial unique index allows one active cycle.      |
| `projects`                        | Proposals and seat counters. `seats_total` 1–10, `0 <= seats_open <= seats_total`. Holds the screening form.  |
| `project_co_mentors`              | Co-mentors credited on a project.                                                                             |
| `slots`                           | Interview slots, online or offline, with capacity and booked count.                                           |
| `enquiries`                       | Student applications with screening answers. One per student per project.                                     |
| `offers`                          | Offers from the lead mentor. `expires_at` is `sent_at` + 24 hours. One pending offer per student and project. |
| `submissions`                     | Deliverables (not yet used by the application).                                                               |
| `certificates`                    | Issued certificates, read by the public verification endpoint.                                                |
| `admin_exceptions`                | Per-case overrides (not yet used by the application).                                                         |
| `audit_logs`                      | Append-only record of administrative actions with the acting user.                                            |
| `lab_sessions`                    | Lab attendance: one entry per student, opening and date, with hours.                                          |
| `timetable_blocks`                | Weekly lab timetable for a cycle.                                                                             |
| `meetings`                        | Review meetings between a mentor and a student.                                                               |
| `teams`, `team_applications`      | Year-round teams, their seats and student applications.                                                       |
| `events`, `event_registrations`   | Workshops, bootcamps and demo days with registrations.                                                        |
| `doubts`                          | Doubt desk queries and mentor resolutions.                                                                    |
| `facilities`, `facility_bookings` | Bookable facilities; overlapping confirmed bookings are refused.                                              |
| `messages`                        | General channel (`project_id` null) and one thread per opening.                                               |

### Status values

- `projects.status`: `draft` → `submitted` → `approved` | `rejected` | `changes_requested`
  (`changes_requested` and withdrawn proposals return to the mentor for editing).
- `enquiries.status`: `submitted`, `slot_booked`, `screened`, `offered`, `enrolled`, `declined`
  (by a mentor), `closed` (the student declined or enrolled elsewhere).
- `offers.status`: `pending`, `accepted`, `declined`, `expired`, `withdrawn`.

`project_number` (`ELC-<year>-<nn>`) is assigned when an admin approves a proposal.
Private student fields (`cgpa`, `roll_number`, `phone`, `hostel`) are returned only to the
mentors of a project the student applied to, never by public endpoints.
