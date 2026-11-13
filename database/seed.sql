-- ==============================================================================
-- ELC Summer Internship Portal Seed Data
-- ==============================================================================

-- 1. Insert Initial Users
INSERT OR IGNORE INTO users (id, email, name, role, department) VALUES
('usr_admin_1', 'elc_management@thapar.edu', 'ELC Management Office', 'admin', 'Experiential Learning Centre'),
('usr_fac_1', 'rkduvedi@thapar.edu', 'Dr. R. K. Duvedi', 'faculty', 'Mechanical Engineering'),
('usr_fac_2', 'bikramjit.sharma@thapar.edu', 'Dr. Bikramjit Sharma', 'faculty', 'Electrical and Instrumentation Engineering'),
('usr_fac_3', 'vivek.panwar@thapar.edu', 'Dr. Vivek Panwar', 'faculty', 'Mechatronics & Robotics'),
('usr_fac_4', 'sharad.saxena@thapar.edu', 'Dr. Sharad Saxena', 'faculty', 'Computer Science and Engineering'),
('usr_stud_1', 'ajain_be23@thapar.edu', 'Aarav Jain', 'student', 'Computer Science and Engineering');

-- 2. Insert Active Internship Cycle
INSERT OR IGNORE INTO cycles (id, name, start_date, end_date, faculty_proposals_deadline, student_enrolment_deadline, is_active) VALUES
('cycle_summer_2026', 'Summer Internship 2026', '2026-06-01', '2026-07-15', '2026-03-31', '2026-05-15', 1);

-- 3. Insert Faculty Projects
INSERT OR IGNORE INTO projects (id, project_number, cycle_id, title, description, department, lead_mentor_id, seats_total, seats_open, status, stipend_funded) VALUES
('proj_thar_ev', 'ELC-2026-01', 'cycle_summer_2026', 'THAR-eV: Full-Scale All-Terrain Electric Vehicle', 'Design, powertrain simulation, battery pack packaging, and fabrication of the 4x4 student electric vehicle.', 'Mechanical Engineering', 'usr_fac_1', 10, 3, 'approved', 1),
('proj_autonomous_vehicle', 'ELC-2026-02', 'cycle_summer_2026', 'Outdoor Autonomous Vehicle & Localization System', 'RTK-GPS, LiDAR-based SLAM, and drive-by-wire controller firmware development.', 'Electrical and Instrumentation Engineering', 'usr_fac_2', 10, 0, 'approved', 1),
('proj_self_balancing_robot', 'ELC-2026-03', 'cycle_summer_2026', 'Two-Wheeled Autonomous Self-Balancing Robot with PID Control', 'Hardware embedded control, IMU filtering, complementary filter implementation and motor drivers.', 'Mechatronics & Robotics', 'usr_fac_3', 8, 2, 'approved', 1),
('proj_cyclone_detection', 'ELC-2026-04', 'cycle_summer_2026', 'Multi-Spectral Satellite Imagery AI Cyclone Severity Prediction', 'Deep learning pipeline with INSAT-3D thermal-IR band imagery for early warning landfall prediction.', 'Computer Science and Engineering', 'usr_fac_4', 10, 5, 'approved', 1);

-- 4. Insert Verified Sample Certificate (For Public Verification Test)
INSERT OR IGNORE INTO certificates (id, certificate_number, student_id, project_id, issue_date, qr_code_hash, status) VALUES
('cert_sample_01', 'ELC-2026-THAR-001', 'usr_stud_1', 'proj_thar_ev', '2026-07-28', 'hash_thar_ev_aarav_2026', 'confirmed');
