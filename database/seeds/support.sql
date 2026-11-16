-- [support] Development facilities. Idempotent; no bookings are seeded.
INSERT INTO facilities (id, name, capacity, equipment, location) VALUES
  ('fac_dev_prototyping', 'Rapid Prototyping Bay (ELC-01)', '4 workstations',
   'Bambu Lab X1-Carbon 3D printers, 100 W CO2 laser cutter, Formlabs SLA resin printer',
   'ELC Ground Floor Bay 1'),
  ('fac_dev_electronics', 'Electronics and SMD Soldering Station', '6 benches',
   'Rigol 4-channel 100 MHz oscilloscopes, SMD hot-air rework, Weller soldering, DC supplies',
   'ELC Hardware Lab Room 104'),
  ('fac_dev_arena', 'Robotics Arena and Drone Flight Cage', '1 team',
   'OptiTrack motion capture, protective tether mesh, battery station',
   'ELC High-Bay Arena'),
  ('fac_dev_gpu', 'High-Performance GPU Simulation Rig', '2 workstations',
   'Dual NVIDIA RTX 4090, AMD Threadripper 64-core, Ubuntu 24.04 with ROS 2 Humble',
   'ELC AI Studio Room 202'),
  ('fac_dev_conference', 'Interdisciplinary Conference Room (ELC-102)', '16 seats',
   '4K interactive smart board, dual cameras, Polycom audio system',
   'ELC First Floor Wing B')
ON CONFLICT DO NOTHING;
