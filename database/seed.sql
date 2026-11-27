-- ==============================================================================
-- Development and test records only. Never apply this file to production:
-- every account here is fictional and can be used with the development sign-in.
-- ==============================================================================

INSERT INTO development_login (id) VALUES (1) ON CONFLICT (id) DO NOTHING;

INSERT INTO users (id, email, name, role, department, cgpa, roll_number) VALUES
  ('usr_dev_admin', 'admin.elc@thapar.edu', 'Test Admin', 'admin', 'Experiential Learning Centre', NULL, NULL),
  ('usr_dev_faculty1', 'faculty.one@thapar.edu', 'Test Faculty One', 'faculty', 'Mechanical Engineering', NULL, NULL),
  ('usr_dev_faculty2', 'faculty.two@thapar.edu', 'Test Faculty Two', 'faculty', 'Electronics and Communication Engineering', NULL, NULL),
  ('usr_dev_student1', 'student.one@thapar.edu', 'Test Student One', 'student', 'Computer Science and Engineering', 8.90, '102303001'),
  ('usr_dev_student2', 'student.two@thapar.edu', 'Test Student Two', 'student', 'Mechanical Engineering', 8.10, '102308002'),
  ('usr_dev_student3', 'student.three@thapar.edu', 'Test Student Three', 'student', 'Electrical Engineering', 7.60, '102304003'),
  ('usr_dev_student4', 'student.four@thapar.edu', 'Test Student Four', 'student', 'Computer Science and Engineering', 9.20, '102303004')
ON CONFLICT (id) DO NOTHING;

INSERT INTO cycles (id, name, start_date, end_date, faculty_proposals_deadline, student_enrolment_deadline, is_active) VALUES
  ('cyc_dev', 'Test Summer Internship', CURRENT_DATE + 120, CURRENT_DATE + 180, CURRENT_DATE + 30, CURRENT_DATE + 90, TRUE)
ON CONFLICT (id) DO NOTHING;

INSERT INTO projects (id, project_number, cycle_id, title, description, department, prerequisites, lead_mentor_id, seats_total, seats_open, status, stipend_funded, screening_instructions, screening_questions, submitted_at, reviewed_by, reviewed_at) VALUES
  ('prj_dev_approved', 'ELC-TEST-01', 'cyc_dev', 'Test project: line-following rover',
   'Seeded test record. Students design, build and tune a line-following rover.',
   'Mechanical Engineering', 'Basic Arduino programming', 'usr_dev_faculty1', 2, 2, 'approved', TRUE,
   'Answer briefly; interviews take fifteen minutes.',
   '["Why do you want to join this project?", "Describe one thing you have built."]',
   now() - interval '3 days', 'usr_dev_admin', now() - interval '2 days'),
  ('prj_dev_draft', NULL, 'cyc_dev', 'Test project: bench power supply',
   'Seeded test record. A draft proposal that has not been submitted.',
   'Electronics and Communication Engineering', '', 'usr_dev_faculty1', 4, 4, 'draft', FALSE, '', '[]',
   NULL, NULL, NULL),
  ('prj_dev_submitted', NULL, 'cyc_dev', 'Test project: campus air-quality sensor',
   'Seeded test record. A proposal waiting for administrative review.',
   'Electronics and Communication Engineering', 'Interest in embedded systems', 'usr_dev_faculty2', 5, 5, 'submitted', FALSE,
   '', '["Which sensors have you used before?"]', now() - interval '1 day', NULL, NULL)
ON CONFLICT (id) DO NOTHING;

INSERT INTO project_co_mentors (project_id, mentor_id) VALUES
  ('prj_dev_approved', 'usr_dev_faculty2')
ON CONFLICT DO NOTHING;

INSERT INTO slots (id, project_id, mode, location_or_url, start_time, duration_minutes, capacity, booked_count) VALUES
  ('slt_dev_1', 'prj_dev_approved', 'offline', 'ELC Block B, Room 104', now() + interval '7 days', 15, 4, 1)
ON CONFLICT (id) DO NOTHING;

INSERT INTO enquiries (id, student_id, project_id, slot_id, screening_answers, status) VALUES
  ('enq_dev_1', 'usr_dev_student1', 'prj_dev_approved', 'slt_dev_1',
   '["I enjoy control systems.", "A weather station on an ESP32."]', 'slot_booked'),
  ('enq_dev_2', 'usr_dev_student2', 'prj_dev_approved', NULL,
   '["I want hands-on fabrication experience.", "A small CNC plotter."]', 'submitted'),
  ('enq_dev_3', 'usr_dev_student3', 'prj_dev_approved', NULL,
   '["Robotics interests me.", "A line follower for a school fair."]', 'submitted')
ON CONFLICT (id) DO NOTHING;
