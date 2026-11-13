-- ==============================================================================
-- ELC Summer Internship Portal Database Schema
-- Compatible with Cloudflare D1 (SQLite) and standard Relational SQL
-- ==============================================================================

-- 1. Users Table (Students, Faculty, Administrators)
CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,
  email TEXT UNIQUE NOT NULL CHECK (email LIKE '%@thapar.edu'),
  name TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('student', 'faculty', 'admin')),
  department TEXT,
  cgpa REAL,
  roll_number TEXT,
  phone TEXT,
  hostel TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);
CREATE INDEX IF NOT EXISTS idx_users_role ON users(role);

-- 2. Internship Cycles Table
CREATE TABLE IF NOT EXISTS cycles (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  start_date DATE NOT NULL,
  end_date DATE NOT NULL,
  faculty_proposals_deadline DATE,
  student_enrolment_deadline DATE,
  is_active INTEGER DEFAULT 0,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 3. Projects Table
CREATE TABLE IF NOT EXISTS projects (
  id TEXT PRIMARY KEY,
  project_number TEXT UNIQUE,
  cycle_id TEXT NOT NULL REFERENCES cycles(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  department TEXT NOT NULL,
  lead_mentor_id TEXT NOT NULL REFERENCES users(id),
  seats_total INTEGER NOT NULL DEFAULT 10 CHECK (seats_total <= 10),
  seats_open INTEGER NOT NULL DEFAULT 10 CHECK (seats_open >= 0 AND seats_open <= seats_total),
  status TEXT NOT NULL DEFAULT 'submitted' CHECK (status IN ('draft', 'submitted', 'approved', 'rejected')),
  stipend_funded INTEGER DEFAULT 0,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_projects_lead_mentor ON projects(lead_mentor_id);
CREATE INDEX IF NOT EXISTS idx_projects_status ON projects(status);
CREATE INDEX IF NOT EXISTS idx_projects_department ON projects(department);

-- 4. Project Co-Mentors
CREATE TABLE IF NOT EXISTS project_co_mentors (
  id TEXT PRIMARY KEY,
  project_id TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  mentor_id TEXT NOT NULL REFERENCES users(id),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(project_id, mentor_id)
);

-- 5. Screening Forms & Questions
CREATE TABLE IF NOT EXISTS screening_forms (
  id TEXT PRIMARY KEY,
  project_id TEXT UNIQUE NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  instructions TEXT,
  form_schema_json TEXT NOT NULL DEFAULT '[]',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 6. Interview & Screening Slots
CREATE TABLE IF NOT EXISTS slots (
  id TEXT PRIMARY KEY,
  project_id TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  mode TEXT NOT NULL CHECK (mode IN ('online', 'offline')),
  location_or_url TEXT NOT NULL,
  start_time TIMESTAMP NOT NULL,
  duration_minutes INTEGER NOT NULL DEFAULT 15,
  capacity INTEGER NOT NULL DEFAULT 1,
  booked_count INTEGER NOT NULL DEFAULT 0 CHECK (booked_count <= capacity),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_slots_project_time ON slots(project_id, start_time);

-- 7. Student Enquiries & Screening Submissions
CREATE TABLE IF NOT EXISTS enquiries (
  id TEXT PRIMARY KEY,
  student_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  project_id TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  slot_id TEXT REFERENCES slots(id),
  screening_answers_json TEXT,
  status TEXT NOT NULL DEFAULT 'submitted' CHECK (status IN ('submitted', 'slot_booked', 'screened', 'offered', 'closed')),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(student_id, project_id)
);

-- 8. Offers Table (Strict 24-hour expiration)
CREATE TABLE IF NOT EXISTS offers (
  id TEXT PRIMARY KEY,
  student_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  project_id TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  sent_by TEXT NOT NULL REFERENCES users(id),
  sent_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  expires_at TIMESTAMP NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'accepted', 'declined', 'expired')),
  responded_at TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_offers_status ON offers(status);
CREATE INDEX IF NOT EXISTS idx_offers_student ON offers(student_id);

-- 9. Internship Deliverable Submissions
CREATE TABLE IF NOT EXISTS submissions (
  id TEXT PRIMARY KEY,
  project_id TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  student_id TEXT NOT NULL REFERENCES users(id),
  ppt_url TEXT,
  poster_url TEXT,
  video_url TEXT,
  report_url TEXT,
  status TEXT NOT NULL DEFAULT 'submitted' CHECK (status IN ('submitted', 'shortlisted', 'rejected')),
  submitted_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 10. Certificates Table (Verified via unique ID / QR code)
CREATE TABLE IF NOT EXISTS certificates (
  id TEXT PRIMARY KEY,
  certificate_number TEXT UNIQUE NOT NULL,
  student_id TEXT NOT NULL REFERENCES users(id),
  project_id TEXT NOT NULL REFERENCES projects(id),
  issue_date DATE NOT NULL,
  qr_code_hash TEXT UNIQUE NOT NULL,
  status TEXT NOT NULL DEFAULT 'confirmed' CHECK (status IN ('shortlisted', 'confirmed', 'revoked')),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_certificates_number ON certificates(certificate_number);
CREATE INDEX IF NOT EXISTS idx_certificates_qr ON certificates(qr_code_hash);

-- 11. Admin Exceptions & Overrides
CREATE TABLE IF NOT EXISTS admin_exceptions (
  id TEXT PRIMARY KEY,
  target_user_id TEXT REFERENCES users(id),
  project_id TEXT REFERENCES projects(id),
  exception_type TEXT NOT NULL,
  reason TEXT NOT NULL,
  approved_by TEXT NOT NULL REFERENCES users(id),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 12. Audit Log (Immutable record of administrative actions)
CREATE TABLE IF NOT EXISTS audit_logs (
  id TEXT PRIMARY KEY,
  admin_id TEXT NOT NULL REFERENCES users(id),
  action TEXT NOT NULL,
  entity_type TEXT NOT NULL,
  entity_id TEXT NOT NULL,
  details_json TEXT,
  timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
