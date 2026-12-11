-- ============================================================================
-- Project: Automated Attendance System for Rural Schools (SIH25012)
-- Database: MySQL 8.0+
-- File: database/sample-data.sql
-- Demo Credentials (Local Development / Demonstration Only):
--   Admin:   username = admin          | password = Admin@123
--   Teacher: username = ramesh.sharma  | password = Teacher@123
--   Teacher: username = sunita.devi    | password = Teacher@123
--   Teacher: username = mahesh.patel   | password = Teacher@123
-- ============================================================================

USE rural_attendance;

-- ----------------------------------------------------------------------------
-- 1. USERS (1 Admin + 3 Teachers)
-- ----------------------------------------------------------------------------
INSERT INTO users (id, username, email, password_hash, full_name, role, active) VALUES
(1, 'admin', 'principal@gramshiksha.edu.in', '$2a$10$P0JX6BAWbT.ra/ELTRcy1uVYZKRBo3I/IFEFo3/8y.neQQr8tiGzS', 'Dr. Arvind Kumar Verma', 'ADMIN', TRUE),
(2, 'ramesh.sharma', 'ramesh.sharma@gramshiksha.edu.in', '$2a$10$1ehXWkYupl0A5OdlP5xBxuku5IKmOP/PSGW.eVmBCZJV.C7wJmI/i', 'Ramesh Chandra Sharma', 'TEACHER', TRUE),
(3, 'sunita.devi', 'sunita.devi@gramshiksha.edu.in', '$2a$10$1ehXWkYupl0A5OdlP5xBxuku5IKmOP/PSGW.eVmBCZJV.C7wJmI/i', 'Sunita Devi Yadav', 'TEACHER', TRUE),
(4, 'mahesh.patel', 'mahesh.patel@gramshiksha.edu.in', '$2a$10$1ehXWkYupl0A5OdlP5xBxuku5IKmOP/PSGW.eVmBCZJV.C7wJmI/i', 'Mahesh Singh Patel', 'TEACHER', TRUE)
ON DUPLICATE KEY UPDATE full_name = VALUES(full_name);

-- ----------------------------------------------------------------------------
-- 2. TEACHERS
-- ----------------------------------------------------------------------------
INSERT INTO teachers (id, user_id, employee_code, phone, subject_specialization, qualification, joining_date) VALUES
(1, 2, 'TCH-2021-001', '9876543210', 'Mathematics & Science', 'B.Sc., B.Ed.', '2021-07-01'),
(2, 3, 'TCH-2022-002', '9876543211', 'Hindi & Social Studies', 'M.A., B.Ed.', '2022-06-15'),
(3, 4, 'TCH-2023-003', '9876543212', 'English & Computer Basics', 'B.A., D.El.Ed.', '2023-08-10')
ON DUPLICATE KEY UPDATE phone = VALUES(phone);

-- ----------------------------------------------------------------------------
-- 3. CLASSES
-- ----------------------------------------------------------------------------
INSERT INTO classes (id, class_name, section, academic_year, room_number, teacher_id) VALUES
(1, 'Class 5', 'A', '2026-2027', 'Room 101', 1),
(2, 'Class 6', 'A', '2026-2027', 'Room 102', 2),
(3, 'Class 7', 'A', '2026-2027', 'Room 103', 3),
(4, 'Class 8', 'A', '2026-2027', 'Room 104', 1)
ON DUPLICATE KEY UPDATE teacher_id = VALUES(teacher_id);

-- ----------------------------------------------------------------------------
-- 4. STUDENTS (24 realistic students across 4 classes)
-- ----------------------------------------------------------------------------
INSERT INTO students (id, student_uid, roll_number, full_name, class_id, section, gender, date_of_birth, parent_name, contact_number, active) VALUES
-- Class 5 - A
(1,  'STU-2026-0001', '5A-01', 'Aarav Pratap Singh',    1, 'A', 'MALE',   '2015-04-12', 'Rajendra Singh',     '9811001101', TRUE),
(2,  'STU-2026-0002', '5A-02', 'Ananya Kumari',         1, 'A', 'FEMALE', '2015-08-21', 'Suresh Prasad',      '9811001102', TRUE),
(3,  'STU-2026-0003', '5A-03', 'Vivaan Kumar Verma',    1, 'A', 'MALE',   '2015-02-17', 'Dinesh Verma',       '9811001103', TRUE),
(4,  'STU-2026-0004', '5A-04', 'Priya Yadav',           1, 'A', 'FEMALE', '2015-11-05', 'Ramnath Yadav',      '9811001104', TRUE),
(5,  'STU-2026-0005', '5A-05', 'Rohan Lal Mahto',       1, 'A', 'MALE',   '2015-06-30', 'Birbal Mahto',       '9811001105', TRUE),
(6,  'STU-2026-0006', '5A-06', 'Kavita Devi',           1, 'A', 'FEMALE', '2015-09-14', 'Mohan Lal',          '9811001106', TRUE),

-- Class 6 - A
(7,  'STU-2026-0007', '6A-01', 'Aditya Narayan Tiwari', 2, 'A', 'MALE',   '2014-03-19', 'Kamlesh Tiwari',     '9811001201', TRUE),
(8,  'STU-2026-0008', '6A-02', 'Pooja Kumari Gupta',    2, 'A', 'FEMALE', '2014-07-08', 'Vinod Gupta',        '9811001202', TRUE),
(9,  'STU-2026-0009', '6A-03', 'Sandeep Kumar Paswan',  2, 'A', 'MALE',   '2014-12-01', 'Lalan Paswan',       '9811001203', TRUE),
(10, 'STU-2026-0010', '6A-04', 'Meena Kumari',          2, 'A', 'FEMALE', '2014-05-25', 'Harish Chandra',     '9811001204', TRUE),
(11, 'STU-2026-0011', '6A-05', 'Deepak Kumar Sahu',     2, 'A', 'MALE',   '2014-10-11', 'Kailash Sahu',       '9811001205', TRUE),
(12, 'STU-2026-0012', '6A-06', 'Neha Kumari Mishra',    2, 'A', 'FEMALE', '2014-01-29', 'Santosh Mishra',     '9811001206', TRUE),

-- Class 7 - A
(13, 'STU-2026-0013', '7A-01', 'Karan Kumar Chauhan',   3, 'A', 'MALE',   '2013-06-14', 'Brijesh Chauhan',    '9811001301', TRUE),
(14, 'STU-2026-0014', '7A-02', 'Roshni Kumari',         3, 'A', 'FEMALE', '2013-09-03', 'Prem Shankar',       '9811001302', TRUE),
(15, 'STU-2026-0015', '7A-03', 'Manish Kumar Patel',    3, 'A', 'MALE',   '2013-04-22', 'Jagdish Patel',      '9811001303', TRUE),
(16, 'STU-2026-0016', '7A-04', 'Suman Kumari Thakur',   3, 'A', 'FEMALE', '2013-11-18', 'Rameshwar Thakur',   '9811001304', TRUE),
(17, 'STU-2026-0017', '7A-05', 'Vikas Kumar Bind',      3, 'A', 'MALE',   '2013-08-07', 'Sitaram Bind',       '9811001305', TRUE),
(18, 'STU-2026-0018', '7A-06', 'Aarti Kumari Rawat',    3, 'A', 'FEMALE', '2013-02-28', 'Gopal Rawat',        '9811001306', TRUE),

-- Class 8 - A
(19, 'STU-2026-0019', '8A-01', 'Nikhil Kumar Pandey',   4, 'A', 'MALE',   '2012-05-10', 'Ashok Pandey',       '9811001401', TRUE),
(20, 'STU-2026-0020', '8A-02', 'Shalini Kumari',        4, 'A', 'FEMALE', '2012-07-19', 'Mahendra Prasad',    '9811001402', TRUE),
(21, 'STU-2026-0021', '8A-03', 'Pankaj Kumar Nishad',   4, 'A', 'MALE',   '2012-10-26', 'Chhotelal Nishad',   '9811001403', TRUE),
(22, 'STU-2026-0022', '8A-04', 'Kajal Kumari Verma',    4, 'A', 'FEMALE', '2012-03-15', 'Shankar Verma',      '9811001404', TRUE),
(23, 'STU-2026-0023', '8A-05', 'Suraj Kumar Bharti',    4, 'A', 'MALE',   '2012-12-09', 'Balram Bharti',      '9811001405', TRUE),
(24, 'STU-2026-0024', '8A-06', 'Divya Kumari Sharma',   4, 'A', 'FEMALE', '2012-01-20', 'Umesh Sharma',       '9811001406', TRUE)
ON DUPLICATE KEY UPDATE full_name = VALUES(full_name);

-- ----------------------------------------------------------------------------
-- 5. SAMPLE ATTENDANCE SESSIONS
-- ----------------------------------------------------------------------------
INSERT INTO attendance_sessions (id, session_uid, class_id, teacher_id, session_date, mode, status, notes) VALUES
(1, 'SES-2026-12-09-C1', 1, 1, '2026-12-09', 'QR',     'SUBMITTED', 'Morning assembly QR check-in'),
(2, 'SES-2026-12-10-C1', 1, 1, '2026-12-10', 'MANUAL', 'SUBMITTED', 'Morning roll call'),
(3, 'SES-2026-12-10-C2', 2, 2, '2026-12-10', 'QR',     'SUBMITTED', 'Class 6 morning QR scan'),
(4, 'SES-2026-12-10-C3', 3, 3, '2026-12-10', 'MANUAL', 'SUBMITTED', 'Class 7 morning roll call'),
(5, 'SES-2026-12-11-C1', 1, 1, '2026-12-11', 'QR',     'SUBMITTED', 'Morning QR attendance')
ON DUPLICATE KEY UPDATE status = VALUES(status);

-- ----------------------------------------------------------------------------
-- 6. SAMPLE ATTENDANCE RECORDS
-- ----------------------------------------------------------------------------
INSERT INTO attendance_records (id, record_uid, session_id, student_id, class_id, attendance_date, status, marked_by, marked_mode, client_created_at, sync_status) VALUES
-- Session 1 (Class 5, 2026-12-09)
(1,  'REC-001', 1, 1, 1, '2026-12-09', 'PRESENT', 2, 'QR', '2026-12-09 08:31:00', 'SYNCED'),
(2,  'REC-002', 1, 2, 1, '2026-12-09', 'PRESENT', 2, 'QR', '2026-12-09 08:31:15', 'SYNCED'),
(3,  'REC-003', 1, 3, 1, '2026-12-09', 'ABSENT',  2, 'QR', '2026-12-09 08:35:00', 'SYNCED'),
(4,  'REC-004', 1, 4, 1, '2026-12-09', 'PRESENT', 2, 'QR', '2026-12-09 08:31:40', 'SYNCED'),
(5,  'REC-005', 1, 5, 1, '2026-12-09', 'LATE',    2, 'QR', '2026-12-09 08:42:10', 'SYNCED'),
(6,  'REC-006', 1, 6, 1, '2026-12-09', 'PRESENT', 2, 'QR', '2026-12-09 08:32:05', 'SYNCED'),

-- Session 2 (Class 5, 2026-12-10)
(7,  'REC-007', 2, 1, 1, '2026-12-10', 'PRESENT', 2, 'MANUAL', '2026-12-10 08:30:00', 'SYNCED'),
(8,  'REC-008', 2, 2, 1, '2026-12-10', 'PRESENT', 2, 'MANUAL', '2026-12-10 08:30:05', 'SYNCED'),
(9,  'REC-009', 2, 3, 1, '2026-12-10', 'PRESENT', 2, 'MANUAL', '2026-12-10 08:30:10', 'SYNCED'),
(10, 'REC-010', 2, 4, 1, '2026-12-10', 'EXCUSED', 2, 'MANUAL', '2026-12-10 08:30:15', 'SYNCED'),
(11, 'REC-011', 2, 5, 1, '2026-12-10', 'PRESENT', 2, 'MANUAL', '2026-12-10 08:30:20', 'SYNCED'),
(12, 'REC-012', 2, 6, 1, '2026-12-10', 'ABSENT',  2, 'MANUAL', '2026-12-10 08:30:25', 'SYNCED'),

-- Session 3 (Class 6, 2026-12-10)
(13, 'REC-013', 3, 7,  2, '2026-12-10', 'PRESENT', 3, 'QR', '2026-12-10 08:33:00', 'SYNCED'),
(14, 'REC-014', 3, 8,  2, '2026-12-10', 'PRESENT', 3, 'QR', '2026-12-10 08:33:12', 'SYNCED'),
(15, 'REC-015', 3, 9,  2, '2026-12-10', 'ABSENT',  3, 'QR', '2026-12-10 08:38:00', 'SYNCED'),
(16, 'REC-016', 3, 10, 2, '2026-12-10', 'PRESENT', 3, 'QR', '2026-12-10 08:33:30', 'SYNCED'),
(17, 'REC-017', 3, 11, 2, '2026-12-10', 'PRESENT', 3, 'QR', '2026-12-10 08:33:45', 'SYNCED'),
(18, 'REC-018', 3, 12, 2, '2026-12-10', 'LATE',    3, 'QR', '2026-12-10 08:45:00', 'SYNCED'),

-- Session 4 (Class 7, 2026-12-10)
(19, 'REC-019', 4, 13, 3, '2026-12-10', 'PRESENT', 4, 'MANUAL', '2026-12-10 08:34:00', 'SYNCED'),
(20, 'REC-020', 4, 14, 3, '2026-12-10', 'PRESENT', 4, 'MANUAL', '2026-12-10 08:34:05', 'SYNCED'),
(21, 'REC-021', 4, 15, 3, '2026-12-10', 'PRESENT', 4, 'MANUAL', '2026-12-10 08:34:10', 'SYNCED'),
(22, 'REC-022', 4, 16, 3, '2026-12-10', 'ABSENT',  4, 'MANUAL', '2026-12-10 08:34:15', 'SYNCED'),
(23, 'REC-023', 4, 17, 3, '2026-12-10', 'PRESENT', 4, 'MANUAL', '2026-12-10 08:34:20', 'SYNCED'),
(24, 'REC-024', 4, 18, 3, '2026-12-10', 'PRESENT', 4, 'MANUAL', '2026-12-10 08:34:25', 'SYNCED'),

-- Session 5 (Class 5, 2026-12-11)
(25, 'REC-025', 5, 1, 1, '2026-12-11', 'PRESENT', 2, 'QR', '2026-12-11 08:30:10', 'SYNCED'),
(26, 'REC-026', 5, 2, 1, '2026-12-11', 'PRESENT', 2, 'QR', '2026-12-11 08:30:22', 'SYNCED'),
(27, 'REC-027', 5, 3, 1, '2026-12-11', 'PRESENT', 2, 'QR', '2026-12-11 08:30:35', 'SYNCED'),
(28, 'REC-028', 5, 4, 1, '2026-12-11', 'PRESENT', 2, 'QR', '2026-12-11 08:30:48', 'SYNCED'),
(29, 'REC-029', 5, 5, 1, '2026-12-11', 'ABSENT',  2, 'QR', '2026-12-11 08:36:00', 'SYNCED'),
(30, 'REC-030', 5, 6, 1, '2026-12-11', 'PRESENT', 2, 'QR', '2026-12-11 08:31:05', 'SYNCED')
ON DUPLICATE KEY UPDATE status = VALUES(status);
