-- ==============================================================================
-- ELC Summer Internship Portal database schema
-- PostgreSQL 15+ (Neon in production, a local container in development)
-- Safe to re-run: every statement is idempotent.
-- ==============================================================================

-- 1. Users (students, faculty, administrators)
CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,
  email TEXT NOT NULL UNIQUE CHECK (email = lower(email) AND email LIKE '%@thapar.edu'),
  name TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'student' CHECK (role IN ('student', 'faculty', 'admin')),
  department TEXT,
  cgpa NUMERIC(4, 2),
  roll_number TEXT,
  phone TEXT,
  hostel TEXT,
  google_sub TEXT UNIQUE,
  last_login_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_users_role ON users (role);

-- 2. Sessions. Only the SHA-256 hash of the cookie token is stored.
CREATE TABLE IF NOT EXISTS sessions (
  token_hash TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  expires_at TIMESTAMPTZ NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_sessions_user ON sessions (user_id);

-- Empty in production. Only the development seed opts a database into passwordless local login.
CREATE TABLE IF NOT EXISTS development_login (
  id INTEGER PRIMARY KEY CHECK (id = 1)
);

-- 3. Internship cycles. At most one is active.
CREATE TABLE IF NOT EXISTS cycles (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL UNIQUE,
  start_date DATE NOT NULL,
  end_date DATE NOT NULL CHECK (end_date >= start_date),
  faculty_proposals_deadline DATE,
  student_enrolment_deadline DATE,
  is_active BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_cycles_single_active ON cycles (is_active) WHERE is_active;

-- 4. Projects (faculty proposals and live seat counters)
CREATE TABLE IF NOT EXISTS projects (
  id TEXT PRIMARY KEY,
  project_number TEXT UNIQUE,
  cycle_id TEXT NOT NULL REFERENCES cycles (id) ON DELETE RESTRICT,
  title TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  department TEXT NOT NULL DEFAULT '',
  prerequisites TEXT NOT NULL DEFAULT '',
  lead_mentor_id TEXT NOT NULL REFERENCES users (id),
  seats_total INTEGER NOT NULL DEFAULT 10 CHECK (seats_total BETWEEN 1 AND 10),
  seats_open INTEGER NOT NULL DEFAULT 10 CHECK (seats_open >= 0 AND seats_open <= seats_total),
  status TEXT NOT NULL DEFAULT 'draft'
    CHECK (status IN ('draft', 'submitted', 'changes_requested', 'approved', 'rejected')),
  stipend_funded BOOLEAN NOT NULL DEFAULT FALSE,
  screening_instructions TEXT NOT NULL DEFAULT '',
  screening_questions JSONB NOT NULL DEFAULT '[]',
  review_note TEXT,
  reviewed_by TEXT REFERENCES users (id),
  reviewed_at TIMESTAMPTZ,
  submitted_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_projects_lead_mentor ON projects (lead_mentor_id);
CREATE INDEX IF NOT EXISTS idx_projects_status ON projects (status);
CREATE INDEX IF NOT EXISTS idx_projects_cycle ON projects (cycle_id);

-- 5. Project co-mentors
CREATE TABLE IF NOT EXISTS project_co_mentors (
  project_id TEXT NOT NULL REFERENCES projects (id) ON DELETE CASCADE,
  mentor_id TEXT NOT NULL REFERENCES users (id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (project_id, mentor_id)
);

CREATE INDEX IF NOT EXISTS idx_co_mentors_mentor ON project_co_mentors (mentor_id);

-- 6. Interview and screening slots
CREATE TABLE IF NOT EXISTS slots (
  id TEXT PRIMARY KEY,
  project_id TEXT NOT NULL REFERENCES projects (id) ON DELETE CASCADE,
  mode TEXT NOT NULL CHECK (mode IN ('online', 'offline')),
  location_or_url TEXT NOT NULL,
  start_time TIMESTAMPTZ NOT NULL,
  duration_minutes INTEGER NOT NULL DEFAULT 15 CHECK (duration_minutes BETWEEN 5 AND 240),
  capacity INTEGER NOT NULL DEFAULT 1 CHECK (capacity BETWEEN 1 AND 50),
  booked_count INTEGER NOT NULL DEFAULT 0 CHECK (booked_count >= 0 AND booked_count <= capacity),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_slots_project_time ON slots (project_id, start_time);

-- 7. Student applications (pre-screening answers and optional slot)
CREATE TABLE IF NOT EXISTS enquiries (
  id TEXT PRIMARY KEY,
  student_id TEXT NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  project_id TEXT NOT NULL REFERENCES projects (id) ON DELETE CASCADE,
  slot_id TEXT REFERENCES slots (id) ON DELETE SET NULL,
  screening_answers JSONB NOT NULL DEFAULT '[]',
  status TEXT NOT NULL DEFAULT 'submitted'
    CHECK (status IN ('submitted', 'slot_booked', 'screened', 'offered', 'enrolled', 'declined', 'closed')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (student_id, project_id)
);

CREATE INDEX IF NOT EXISTS idx_enquiries_project ON enquiries (project_id);

-- 8. Offers. expires_at is always sent_at + 24 hours.
CREATE TABLE IF NOT EXISTS offers (
  id TEXT PRIMARY KEY,
  student_id TEXT NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  project_id TEXT NOT NULL REFERENCES projects (id) ON DELETE CASCADE,
  sent_by TEXT NOT NULL REFERENCES users (id),
  sent_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  expires_at TIMESTAMPTZ NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending', 'accepted', 'declined', 'expired', 'withdrawn')),
  responded_at TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS idx_offers_project_status ON offers (project_id, status);
CREATE INDEX IF NOT EXISTS idx_offers_student ON offers (student_id);
CREATE UNIQUE INDEX IF NOT EXISTS idx_offers_one_pending
  ON offers (student_id, project_id) WHERE status = 'pending';

-- 9. Internship deliverable submissions
CREATE TABLE IF NOT EXISTS submissions (
  id TEXT PRIMARY KEY,
  project_id TEXT NOT NULL REFERENCES projects (id) ON DELETE CASCADE,
  student_id TEXT NOT NULL REFERENCES users (id),
  ppt_url TEXT,
  poster_url TEXT,
  video_url TEXT,
  report_url TEXT,
  status TEXT NOT NULL DEFAULT 'submitted' CHECK (status IN ('submitted', 'shortlisted', 'rejected')),
  submitted_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 10. Certificates (verified publicly by number)
CREATE TABLE IF NOT EXISTS certificates (
  id TEXT PRIMARY KEY,
  certificate_number TEXT NOT NULL UNIQUE,
  student_id TEXT NOT NULL REFERENCES users (id),
  project_id TEXT NOT NULL REFERENCES projects (id),
  issue_date DATE NOT NULL,
  qr_code_hash TEXT NOT NULL UNIQUE,
  status TEXT NOT NULL DEFAULT 'confirmed' CHECK (status IN ('shortlisted', 'confirmed', 'revoked')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 11. Admin exceptions and overrides
CREATE TABLE IF NOT EXISTS admin_exceptions (
  id TEXT PRIMARY KEY,
  target_user_id TEXT REFERENCES users (id),
  project_id TEXT REFERENCES projects (id),
  exception_type TEXT NOT NULL,
  reason TEXT NOT NULL,
  approved_by TEXT NOT NULL REFERENCES users (id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 12. Audit log (append-only record of administrative actions)
CREATE TABLE IF NOT EXISTS audit_logs (
  id TEXT PRIMARY KEY,
  actor_id TEXT NOT NULL REFERENCES users (id),
  action TEXT NOT NULL,
  entity_type TEXT NOT NULL,
  entity_id TEXT NOT NULL,
  details JSONB NOT NULL DEFAULT '{}',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_audit_created ON audit_logs (created_at DESC);

-- ==============================================================================
-- Portal modules. Each block is owned by one feature slice.
-- ==============================================================================

-- Profile and opening details
ALTER TABLE users ADD COLUMN IF NOT EXISTS designation TEXT;
ALTER TABLE users ADD COLUMN IF NOT EXISTS year_of_study INTEGER CHECK (year_of_study BETWEEN 1 AND 6);
ALTER TABLE users ADD COLUMN IF NOT EXISTS bio TEXT NOT NULL DEFAULT '';
ALTER TABLE users ADD COLUMN IF NOT EXISTS skills JSONB NOT NULL DEFAULT '[]';
ALTER TABLE users ADD COLUMN IF NOT EXISTS resume_url TEXT;
ALTER TABLE users ADD COLUMN IF NOT EXISTS github_url TEXT;
ALTER TABLE users ADD COLUMN IF NOT EXISTS linkedin_url TEXT;

ALTER TABLE projects ADD COLUMN IF NOT EXISTS kind TEXT NOT NULL DEFAULT 'project'
  CHECK (kind IN ('project', 'fellowship', 'hackathon', 'event'));
ALTER TABLE projects ADD COLUMN IF NOT EXISTS reward TEXT NOT NULL DEFAULT '';
ALTER TABLE projects ADD COLUMN IF NOT EXISTS application_deadline DATE;

-- [pipeline] Stage 2 deliverables: one row per enrolled student and project
ALTER TABLE submissions ADD COLUMN IF NOT EXISTS repo_url TEXT;
ALTER TABLE submissions ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ NOT NULL DEFAULT now();
CREATE UNIQUE INDEX IF NOT EXISTS idx_submissions_student_project
  ON submissions (project_id, student_id);
CREATE UNIQUE INDEX IF NOT EXISTS idx_certificates_student_project
  ON certificates (project_id, student_id);
ALTER TABLE certificates ADD COLUMN IF NOT EXISTS issued_by TEXT REFERENCES users (id);

-- [attendance] Lab hours log
CREATE TABLE IF NOT EXISTS lab_sessions (
  id TEXT PRIMARY KEY,
  student_id TEXT NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  project_id TEXT NOT NULL REFERENCES projects (id) ON DELETE CASCADE,
  session_date DATE NOT NULL,
  hours NUMERIC(4, 2) NOT NULL CHECK (hours >= 0 AND hours <= 12),
  status TEXT NOT NULL DEFAULT 'present' CHECK (status IN ('present', 'absent')),
  notes TEXT NOT NULL DEFAULT '',
  logged_by TEXT NOT NULL REFERENCES users (id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (student_id, project_id, session_date)
);
CREATE INDEX IF NOT EXISTS idx_lab_sessions_project ON lab_sessions (project_id, session_date);

-- [attendance] Weekly lab timetable
CREATE TABLE IF NOT EXISTS timetable_blocks (
  id TEXT PRIMARY KEY,
  cycle_id TEXT NOT NULL REFERENCES cycles (id) ON DELETE CASCADE,
  weekday INTEGER NOT NULL CHECK (weekday BETWEEN 1 AND 7), -- 1 = Monday
  start_time TIME NOT NULL,
  end_time TIME NOT NULL CHECK (end_time > start_time),
  title TEXT NOT NULL,
  location TEXT NOT NULL DEFAULT '',
  mentor_id TEXT REFERENCES users (id) ON DELETE SET NULL,
  cohort TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- [attendance] Review meetings between a mentor and a student
CREATE TABLE IF NOT EXISTS meetings (
  id TEXT PRIMARY KEY,
  project_id TEXT REFERENCES projects (id) ON DELETE SET NULL,
  faculty_id TEXT NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  student_id TEXT NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  scheduled_at TIMESTAMPTZ NOT NULL,
  agenda TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'scheduled' CHECK (status IN ('scheduled', 'completed', 'cancelled')),
  created_by TEXT NOT NULL REFERENCES users (id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_meetings_time ON meetings (scheduled_at);

-- [programme] Year-round teams
CREATE TABLE IF NOT EXISTS teams (
  id TEXT PRIMARY KEY,
  code TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  domain TEXT NOT NULL DEFAULT '',
  description TEXT NOT NULL DEFAULT '',
  lead_mentor_id TEXT REFERENCES users (id) ON DELETE SET NULL,
  seats_total INTEGER NOT NULL CHECK (seats_total BETWEEN 1 AND 200),
  seats_filled INTEGER NOT NULL DEFAULT 0 CHECK (seats_filled >= 0 AND seats_filled <= seats_total),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS team_applications (
  id TEXT PRIMARY KEY,
  team_id TEXT NOT NULL REFERENCES teams (id) ON DELETE CASCADE,
  student_id TEXT NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  note TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'accepted', 'rejected')),
  decided_by TEXT REFERENCES users (id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (team_id, student_id)
);

-- [programme] Workshops, bootcamps and demo days
CREATE TABLE IF NOT EXISTS events (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  kind TEXT NOT NULL DEFAULT 'workshop' CHECK (kind IN ('workshop', 'bootcamp', 'demo_day', 'other')),
  description TEXT NOT NULL DEFAULT '',
  event_date DATE NOT NULL,
  start_time TIME NOT NULL,
  end_time TIME NOT NULL CHECK (end_time > start_time),
  location TEXT NOT NULL DEFAULT '',
  mentor_id TEXT REFERENCES users (id) ON DELETE SET NULL,
  created_by TEXT NOT NULL REFERENCES users (id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS event_registrations (
  event_id TEXT NOT NULL REFERENCES events (id) ON DELETE CASCADE,
  user_id TEXT NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (event_id, user_id)
);

-- [support] Doubt desk
CREATE TABLE IF NOT EXISTS doubts (
  id TEXT PRIMARY KEY,
  student_id TEXT NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  project_id TEXT REFERENCES projects (id) ON DELETE SET NULL,
  category TEXT NOT NULL CHECK (category IN ('hardware', 'software', 'process', 'other')),
  title TEXT NOT NULL,
  body TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'resolved')),
  resolution TEXT,
  resolved_by TEXT REFERENCES users (id),
  resolved_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- [support] Facilities and bookings
CREATE TABLE IF NOT EXISTS facilities (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL UNIQUE,
  capacity TEXT NOT NULL DEFAULT '',
  equipment TEXT NOT NULL DEFAULT '',
  location TEXT NOT NULL DEFAULT '',
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS facility_bookings (
  id TEXT PRIMARY KEY,
  facility_id TEXT NOT NULL REFERENCES facilities (id) ON DELETE CASCADE,
  user_id TEXT NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  booking_date DATE NOT NULL,
  start_time TIME NOT NULL,
  end_time TIME NOT NULL CHECK (end_time > start_time),
  purpose TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'confirmed' CHECK (status IN ('confirmed', 'released')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_bookings_facility_date ON facility_bookings (facility_id, booking_date);

-- [support] Messages: project_id NULL is the general channel
CREATE TABLE IF NOT EXISTS messages (
  id TEXT PRIMARY KEY,
  project_id TEXT REFERENCES projects (id) ON DELETE CASCADE,
  user_id TEXT NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  body TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_messages_channel ON messages (project_id, created_at);


-- [applications] Student application profile & resume fields
ALTER TABLE enquiries ADD COLUMN IF NOT EXISTS applicant_name TEXT NOT NULL DEFAULT '';
ALTER TABLE enquiries ADD COLUMN IF NOT EXISTS applicant_phone TEXT NOT NULL DEFAULT '';
ALTER TABLE enquiries ADD COLUMN IF NOT EXISTS applicant_email TEXT NOT NULL DEFAULT '';
ALTER TABLE enquiries ADD COLUMN IF NOT EXISTS applicant_skills TEXT NOT NULL DEFAULT '';
ALTER TABLE enquiries ADD COLUMN IF NOT EXISTS github_url TEXT NOT NULL DEFAULT '';
ALTER TABLE enquiries ADD COLUMN IF NOT EXISTS linkedin_url TEXT NOT NULL DEFAULT '';
ALTER TABLE enquiries ADD COLUMN IF NOT EXISTS project_details TEXT NOT NULL DEFAULT '';
ALTER TABLE enquiries ADD COLUMN IF NOT EXISTS resume_filename TEXT NOT NULL DEFAULT '';
ALTER TABLE enquiries ADD COLUMN IF NOT EXISTS resume_data TEXT NOT NULL DEFAULT '';
