# ELC Portal Database Specification

The ELC Summer Internship Portal utilizes a relational database model implemented on **Cloudflare D1** (distributed SQLite) for production and local SQLite for development.

---

## 1. Environments

- **Local Development**: Emulated D1 via Wrangler (`.wrangler/state/v3/d1/`). Managed via `database/local-setup.sh`.
- **Deployed Production**: Cloudflare D1 distributed SQL database. Managed via `database/deploy-setup.sh`.

---

## 2. Table Specifications

### `users`

Contains student, faculty, and administrative accounts.

- `id` (TEXT, PK): Unique user ID
- `email` (TEXT, UNIQUE): Must match `%@thapar.edu`
- `role` (TEXT): `student`, `faculty`, or `admin`
- `department` (TEXT)
- `cgpa` (REAL, private)
- `roll_number` (TEXT, private)

### `projects`

- `id` (TEXT, PK)
- `project_number` (TEXT, UNIQUE): E.g., `ELC-2026-01`
- `title` (TEXT)
- `lead_mentor_id` (TEXT, FK -> users.id)
- `seats_total` (INTEGER): Capped at 10
- `seats_open` (INTEGER): Real-time counter
- `status` (TEXT): `draft`, `submitted`, `approved`, `rejected`

### `offers`

- `id` (TEXT, PK)
- `student_id` (TEXT, FK -> users.id)
- `project_id` (TEXT, FK -> projects.id)
- `sent_at` (TIMESTAMP)
- `expires_at` (TIMESTAMP): **Strictly sent_at + 24 hours**
- `status` (TEXT): `pending`, `accepted`, `declined`, `expired`

### `certificates`

- `id` (TEXT, PK)
- `certificate_number` (TEXT, UNIQUE)
- `student_id` (TEXT, FK -> users.id)
- `project_id` (TEXT, FK -> projects.id)
- `qr_code_hash` (TEXT, UNIQUE)
- `status` (TEXT): `shortlisted`, `confirmed`, `revoked`
