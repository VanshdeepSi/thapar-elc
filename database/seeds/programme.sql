-- Development records for the programme module (teams and events). Never apply to production.

INSERT INTO teams (id, code, name, domain, description, lead_mentor_id, seats_total) VALUES
  ('team_dev_sampaati', 'SAMPAATI', 'Team Sampaati', 'Aerospace & Autonomous UAS',
   'Seeded test record. Student team working on unmanned aerial systems.', 'usr_dev_faculty1', 18),
  ('team_dev_geforce', 'GEFORCE', 'Team Geforce', 'Formula Student & Powertrain',
   'Seeded test record. Student team working on a Formula Student vehicle.', 'usr_dev_faculty1', 22),
  ('team_dev_tharev', 'THAREV', 'Team Tharev', 'Electric Vehicles & Battery Tech',
   'Seeded test record. Student team working on electric vehicles and battery systems.', 'usr_dev_faculty2', 16),
  ('team_dev_av_group', 'AV_GROUP', 'Autonomous Vehicle Research Group', 'Robotics, LIDAR & Edge AI',
   'Seeded test record. Student group working on autonomous ground vehicles.', 'usr_dev_faculty2', 15)
ON CONFLICT DO NOTHING;

INSERT INTO team_applications (id, team_id, student_id, note) VALUES
  ('tap_dev_1', 'team_dev_sampaati', 'usr_dev_student1', 'Seeded test application.'),
  ('tap_dev_2', 'team_dev_geforce', 'usr_dev_student2', 'Seeded test application.')
ON CONFLICT DO NOTHING;

INSERT INTO events (id, title, kind, event_date, start_time, end_time, location, mentor_id, created_by) VALUES
  ('evt_dev_orientation', 'Test event: internship orientation', 'bootcamp', CURRENT_DATE + 14,
   '11:00', '13:30', 'Main Auditorium', 'usr_dev_faculty1', 'usr_dev_admin'),
  ('evt_dev_pcb', 'Test event: PCB fabrication workshop', 'workshop', CURRENT_DATE + 3,
   '14:00', '18:00', 'ELC MakerSpace, Room 104', 'usr_dev_faculty2', 'usr_dev_faculty2'),
  ('evt_dev_demo', 'Test event: project demo day', 'demo_day', CURRENT_DATE - 20,
   '10:00', '16:00', 'ELC Block B', 'usr_dev_faculty1', 'usr_dev_admin')
ON CONFLICT DO NOTHING;

INSERT INTO event_registrations (event_id, user_id) VALUES
  ('evt_dev_orientation', 'usr_dev_student1'),
  ('evt_dev_orientation', 'usr_dev_student2'),
  ('evt_dev_demo', 'usr_dev_student3')
ON CONFLICT DO NOTHING;
