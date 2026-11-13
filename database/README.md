# ELC Portal Database Architecture (Local & Deployed)

This directory manages the relational database schemas, migrations, and seed datasets for the **ELC Summer Internship Portal** across both **Local Development** and **Deployed Cloudflare D1 Production**.

---

## 1. Local Database Environment

The local database runs on Cloudflare D1's local SQLite storage layer emulated through Wrangler. No external database servers or Docker containers are required.

### Setup and Migration Commands (Local)

1. **Apply Schema to Local Database:**

   ```sh
   npx wrangler d1 execute elc-portal-db --local --file=database/schema.sql
   ```

2. **Seed Local Database with Test Records:**

   ```sh
   npx wrangler d1 execute elc-portal-db --local --file=database/seed.sql
   ```

3. **Inspect Local Database Records:**
   ```sh
   npx wrangler d1 execute elc-portal-db --local --command="SELECT id, project_number, title, seats_open FROM projects"
   ```

Local database files are stored automatically by Wrangler in `.wrangler/state/v3/d1/` and are ignored by git.

---

## 2. Deployed Cloudflare D1 Production Environment

In production, the backend Cloudflare Worker binds directly to Cloudflare D1 (a globally distributed, serverless SQL database built on SQLite with automatic replication and snapshots).

### Setup and Deployment Commands (Deployed / Production)

1. **Create the Cloudflare D1 Database (One-time):**

   ```sh
   npx wrangler d1 create elc-portal-db
   ```

   _Copy the output `database_id` into `backend/wrangler.json` under `d1_databases[0].database_id`._

2. **Apply Schema Migrations to Production:**

   ```sh
   npx wrangler d1 execute elc-portal-db --remote --file=database/schema.sql
   ```

3. **Seed Initial Cycles and Faculty Accounts to Production:**

   ```sh
   npx wrangler d1 execute elc-portal-db --remote --file=database/seed.sql
   ```

4. **Query Production Database:**

   ```sh
   npx wrangler d1 execute elc-portal-db --remote --command="SELECT count(*) as total_projects FROM projects"
   ```

5. **Create Automated Backup / Snapshot:**
   ```sh
   npx wrangler d1 export elc-portal-db --remote --output=database/backup-$(date +%Y%m%d).sql
   ```

---

## 3. Database Schema Overview

```
                      +-------------------+
                      |       users       |
                      +-------------------+
                                | 1
                                |
             +------------------+------------------+
             | lead_mentor                         | student
             v *                                   v *
      +--------------+      1        *     +---------------+
      |   projects   |<--------------------|   enquiries   |
      +--------------+                     +---------------+
             | 1                                   |
             |                                     v
             | *                               +---------------+
             +---------> slots <---------------|    offers     |
             |                                 +---------------+
             v *                                   |
      +--------------+                             v
      | submissions  |<--------------------+ certificates
      +--------------+
```

### Table Dictionary

| Table                | Purpose                                    | Retention / Constraints               |
| :------------------- | :----------------------------------------- | :------------------------------------ |
| `users`              | Students, Faculty, Administrators          | Email constrained to `@thapar.edu`    |
| `cycles`             | Summer internship timelines                | 1 active cycle at any given time      |
| `projects`           | Faculty proposals and seat counters        | Maximum 10 seats per project          |
| `project_co_mentors` | Co-mentors credited on projects            | Junction table                        |
| `screening_forms`    | Project-specific screening criteria        | JSON form schema                      |
| `slots`              | Screening & interview windows              | Online/offline, capacity limits       |
| `enquiries`          | Student project applications               | 1 application per student per project |
| `offers`             | Official offer sent by lead mentor         | **Expires strictly after 24 hours**   |
| `submissions`        | Team deliverables (PPT, video, poster)     | Required before certification         |
| `certificates`       | Issued credentials with unique QR hash     | Public verification endpoint          |
| `admin_exceptions`   | Per-student or per-faculty limit overrides | Full administrative attribution       |
| `audit_logs`         | Immutable audit trail                      | Append-only security logging          |
