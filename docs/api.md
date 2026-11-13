# ELC Portal REST API & Swagger Documentation

The backend service runs as a Cloudflare Worker (or locally with Node / Wrangler).

---

## 1. Quick Links

- **Production API**: `https://elc-backend.mlsctiet.com`
- **Interactive Swagger UI**: [`/docs`](https://elc-backend.mlsctiet.com/docs)
- **Raw OpenAPI 3.1 Spec**: [`/openapi.json`](https://elc-backend.mlsctiet.com/openapi.json)
- **Health Check**: [`/health`](https://elc-backend.mlsctiet.com/health)

---

## 2. API Endpoints Summary

### System & Health

- `GET /health`: Returns service health, uptime, environment, and DB status.

### Authentication

- `POST /api/auth/login`: Authenticates institutional Google OAuth tokens (`@thapar.edu` only). Returns session token and user role (`student`, `faculty`, `admin`).

### Projects & Directory

- `GET /api/projects`: Retrieves paginated live project directory. Supports filtering by `department` and `openOnly`.
- `POST /api/projects/submit`: Faculty submits a project proposal (1 lead mentor, co-mentors, up to 10 seats).

### Screening & Slot Booking

- `GET /api/slots?projectId={id}`: Lists available interview slots.
- `POST /api/slots/book`: Books an interview slot with pre-screening answers.

### Offers & Enrolment

- `POST /api/offers/send`: Faculty sends offer within open seats.
- `POST /api/offers/accept`: Student accepts offer within 24 hours. Automatically closes all other applications.

### Deliverables & Verification

- `POST /api/submissions`: Uploads team deliverables (PPT, poster, video) and student individual report.
- `GET /api/verify/{certificateId}`: Public, unauthenticated verification of certificate validity. **Strictly never exposes private student details (CGPA, phone, hostel, email).**

### Administration

- `GET /api/admin/dashboard`: Cycle status, proposal counts, enrollment counts.
- `POST /api/admin/exceptions`: Grants per-case administrative overrides.
- `GET /api/admin/exports`: Exports CSV/Excel data.
