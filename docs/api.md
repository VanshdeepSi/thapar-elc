# ELC Portal REST API & Swagger Documentation

The backend service runs as a Cloudflare Worker (or locally with Node / Wrangler).

---

## 1. Quick Links

- **Production API**: `https://elc-backend.mlsctiet.com`
- **Interactive Swagger UI**: [`/docs`](https://elc-backend.mlsctiet.com/docs)
- **Raw OpenAPI 3.1 Spec**: [`/openapi.json`](https://elc-backend.mlsctiet.com/openapi.json)
- **Health Check**: [`/health`](https://elc-backend.mlsctiet.com/health)

---

## 2. Conventions

- Responses are `{ "success": true, "data": ... }` or `{ "success": false, "error": "..." }`.
- HTTPS sign-in sets `__Host-elc_session` with `Secure`, `HttpOnly` and `SameSite=Strict`. Local HTTP uses `elc_session`. Send credentials and an allowed `Origin` on sign-in and every cookie-authenticated write, including API clients outside a browser.
- `401` means not signed in, `403` wrong role or not the lead mentor, `404` missing or not
  yours, `409` the record is in a state that does not allow the action.

## 3. Endpoints

The complete, current list with request bodies is generated at `/docs` from
`backend/src/openapi.ts`. In summary:

| Area           | Endpoints                                                                                                            | Access           |
| -------------- | -------------------------------------------------------------------------------------------------------------------- | ---------------- |
| System         | `GET /health`                                                                                                        | Public           |
| Authentication | `GET /api/auth/config`, `POST /api/auth/google`, `GET /api/auth/me`, `POST /api/auth/logout`                         | Public           |
| Authentication | `POST /api/auth/dev-login` (loopback and seeded development database)                                                | Development only |
| Directory      | `GET /api/projects` (approved projects in the active cycle)                                                          | Public           |
| Verification   | `GET /api/verify/{certificateNumber}` (never exposes CGPA, phone, hostel or email)                                   | Public           |
| Faculty        | `/api/faculty/overview`, `/mentors`, `/projects` (create, read, update, delete, submit, withdraw)                    | Faculty, admin   |
| Faculty        | `/api/faculty/projects/{id}/slots`, `/applicants/{enquiryId}/status`, `/applicants/{enquiryId}/offer`, `/offers/..`  | Faculty, admin   |
| Admin          | `/api/admin/dashboard`, `/cycles`, `/projects`, `/projects/{id}/review`, `/users`, `/audit`, `/exports/projects.csv` | Admin            |
| Student        | `/api/student/applications`, `/projects/{id}/apply`, `/offers/{id}/respond`                                          | Student          |

| Pipeline | `/api/pipeline`, `/api/pipeline/{enquiryId}/deliverables`, `/certify`, `/api/cohort(.csv)`, `/api/certificates(.csv)` | Signed in; by role |
| Attendance | `/api/attendance`, `/api/attendance/roster`, `/api/timetable`, `/api/meetings` | Signed in; by role |
| Programme | `/api/teams` (apply, applications, decide), `/api/events` (register, roster) | Signed in; by role |
| Support | `/api/doubts`, `/api/facilities`, `/api/facility-bookings`, `/api/messages` | Signed in; by role |
| People | `/api/people/students`, `/api/people/faculty` | Signed in; by role |

Only the lead mentor can edit, submit, withdraw or delete an opening and send or withdraw offers.
Co-mentors can view it, manage slots and screen applicants. Only an admin can certify. Openings carry `kind`, `reward` and `applicationDeadline`; applying after the deadline
is refused with 409. `GET /api/projects` accepts `kind=` and `id=`.

Opening reviewers fetch private profile fields at `GET /api/faculty/projects/{id}/applicants/{enquiryId}` and the PDF attachment at its `/resume` subpath. The Worker records each successful download. Deliverables use HTTPS links.

Not implemented: notifications,
`POST /api/admin/exceptions`.

## Administrative review and audit history

The admin dashboard returns `awaitingReview` across all cycles. Its `proposals` breakdown remains scoped to the active cycle.

`GET /api/admin/audit` accepts optional `q` (search text), `action` (exact action key) and `page` (one-based). Search and action filters apply to the full history. The response contains `entries`, `total`, `page`, `pageSize` (100) and the available `actions` with display labels. Entries are ordered newest first.
