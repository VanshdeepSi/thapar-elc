-- [people] Profile details for the fictional development accounts. Safe to re-run:
-- a value is written only while the column is still empty, so edits made in the portal stay.

UPDATE users SET designation = 'Assistant Professor'
 WHERE id IN ('usr_dev_faculty1', 'usr_dev_faculty2') AND designation IS NULL;
UPDATE users SET designation = 'Portal administrator'
 WHERE id = 'usr_dev_admin' AND designation IS NULL;

UPDATE users SET year_of_study = 3
 WHERE id IN ('usr_dev_student1', 'usr_dev_student4') AND year_of_study IS NULL;
UPDATE users SET year_of_study = 2
 WHERE id IN ('usr_dev_student2', 'usr_dev_student3') AND year_of_study IS NULL;

UPDATE users SET skills = '["Embedded C", "Python", "PCB design"]'
 WHERE id = 'usr_dev_student1' AND skills = '[]';
UPDATE users SET skills = '["CAD", "3D printing"]'
 WHERE id = 'usr_dev_student2' AND skills = '[]';
UPDATE users SET skills = '["Circuit simulation", "MATLAB"]'
 WHERE id = 'usr_dev_student3' AND skills = '[]';
