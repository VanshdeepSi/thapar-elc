-- Development records for the attendance module: a weekly timetable, a short lab log and one
-- review meeting. Fictional accounts only; safe to re-run.

INSERT INTO timetable_blocks (id, cycle_id, weekday, start_time, end_time, title, location, mentor_id, cohort) VALUES
  ('ttb_dev_1', 'cyc_dev', 1, '09:30', '12:30', 'Robotics and automation prototyping', 'ELC Bay A', 'usr_dev_faculty1', 'Cohort A'),
  ('ttb_dev_2', 'cyc_dev', 2, '14:00', '17:00', 'Drone flight testing', 'ELC flight cage', 'usr_dev_faculty2', 'Cohort B'),
  ('ttb_dev_3', 'cyc_dev', 3, '10:00', '13:00', 'Computer vision bench', 'ELC vision lab', 'usr_dev_faculty2', 'Cohort A'),
  ('ttb_dev_4', 'cyc_dev', 4, '14:30', '17:30', 'Embedded systems and instrumentation', 'Mechatronics bay', 'usr_dev_faculty1', 'Cohort B'),
  ('ttb_dev_5', 'cyc_dev', 5, '15:00', '17:30', 'Cohort review and demonstrations', 'ELC seminar room', NULL, 'All cohorts')
ON CONFLICT DO NOTHING;

INSERT INTO lab_sessions (id, student_id, project_id, session_date, hours, status, notes, logged_by) VALUES
  ('lab_dev_1', 'usr_dev_student1', 'prj_dev_approved', CURRENT_DATE - 15, 3.5, 'present', 'Chassis assembly', 'usr_dev_faculty1'),
  ('lab_dev_2', 'usr_dev_student1', 'prj_dev_approved', CURRENT_DATE - 8, 4, 'present', 'Sensor array calibration', 'usr_dev_faculty1'),
  ('lab_dev_3', 'usr_dev_student1', 'prj_dev_approved', CURRENT_DATE - 1, 0, 'absent', '', 'usr_dev_faculty2'),
  ('lab_dev_4', 'usr_dev_student2', 'prj_dev_approved', CURRENT_DATE - 8, 3, 'present', 'Motor driver wiring', 'usr_dev_faculty1'),
  ('lab_dev_5', 'usr_dev_student2', 'prj_dev_approved', CURRENT_DATE - 1, 4.5, 'present', 'Control loop tuning', 'usr_dev_admin')
ON CONFLICT DO NOTHING;

INSERT INTO meetings (id, project_id, faculty_id, student_id, scheduled_at, agenda, status, created_by) VALUES
  ('mtg_dev_1', 'prj_dev_approved', 'usr_dev_faculty1', 'usr_dev_student1', now() + interval '3 days', 'Review of the rover control loop', 'scheduled', 'usr_dev_student1')
ON CONFLICT DO NOTHING;
