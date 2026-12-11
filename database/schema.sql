-- ============================================================================
-- Project: Automated Attendance System for Rural Schools (SIH25012)
-- Database: MySQL 8.0+
-- File: database/schema.sql
-- ============================================================================

CREATE DATABASE IF NOT EXISTS rural_attendance
    CHARACTER SET utf8mb4
    COLLATE utf8mb4_unicode_ci;

USE rural_attendance;

-- ----------------------------------------------------------------------------
-- 1. USERS TABLE (Authentication & RBAC)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS users (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    username VARCHAR(60) NOT NULL,
    email VARCHAR(120) NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    full_name VARCHAR(120) NOT NULL,
    role ENUM('ADMIN', 'TEACHER') NOT NULL,
    active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT uk_users_username UNIQUE (username),
    CONSTRAINT uk_users_email UNIQUE (email)
) ENGINE=InnoDB;

CREATE INDEX idx_users_role ON users(role);

-- ----------------------------------------------------------------------------
-- 2. TEACHERS TABLE
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS teachers (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    user_id BIGINT NOT NULL,
    employee_code VARCHAR(40) NOT NULL,
    phone VARCHAR(20) NULL,
    subject_specialization VARCHAR(100) NULL,
    qualification VARCHAR(100) NULL,
    joining_date DATE NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT uk_teachers_user_id UNIQUE (user_id),
    CONSTRAINT uk_teachers_employee_code UNIQUE (employee_code),
    CONSTRAINT fk_teachers_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- ----------------------------------------------------------------------------
-- 3. CLASSES TABLE
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS classes (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    class_name VARCHAR(50) NOT NULL,
    section VARCHAR(20) NOT NULL,
    academic_year VARCHAR(20) NOT NULL DEFAULT '2026-2027',
    room_number VARCHAR(30) NULL,
    teacher_id BIGINT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT uk_classes_name_section_year UNIQUE (class_name, section, academic_year),
    CONSTRAINT fk_classes_teacher FOREIGN KEY (teacher_id) REFERENCES teachers(id) ON DELETE SET NULL
) ENGINE=InnoDB;

CREATE INDEX idx_classes_teacher_id ON classes(teacher_id);

-- ----------------------------------------------------------------------------
-- 4. STUDENTS TABLE
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS students (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    student_uid VARCHAR(64) NOT NULL,
    roll_number VARCHAR(30) NOT NULL,
    full_name VARCHAR(120) NOT NULL,
    class_id BIGINT NOT NULL,
    section VARCHAR(20) NOT NULL,
    gender ENUM('MALE', 'FEMALE', 'OTHER') NOT NULL,
    date_of_birth DATE NULL,
    parent_name VARCHAR(120) NULL,
    contact_number VARCHAR(20) NULL,
    active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT uk_students_uid UNIQUE (student_uid),
    CONSTRAINT uk_students_class_roll UNIQUE (class_id, roll_number),
    CONSTRAINT fk_students_class FOREIGN KEY (class_id) REFERENCES classes(id) ON DELETE RESTRICT
) ENGINE=InnoDB;

CREATE INDEX idx_students_class_id ON students(class_id);
CREATE INDEX idx_students_full_name ON students(full_name);

-- ----------------------------------------------------------------------------
-- 5. ATTENDANCE SESSIONS TABLE
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS attendance_sessions (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    session_uid VARCHAR(64) NOT NULL,
    class_id BIGINT NOT NULL,
    teacher_id BIGINT NULL,
    session_date DATE NOT NULL,
    mode ENUM('MANUAL', 'QR') NOT NULL DEFAULT 'MANUAL',
    status ENUM('OPEN', 'SUBMITTED') NOT NULL DEFAULT 'OPEN',
    notes VARCHAR(500) NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT uk_sessions_uid UNIQUE (session_uid),
    CONSTRAINT fk_sessions_class FOREIGN KEY (class_id) REFERENCES classes(id) ON DELETE CASCADE,
    CONSTRAINT fk_sessions_teacher FOREIGN KEY (teacher_id) REFERENCES teachers(id) ON DELETE SET NULL
) ENGINE=InnoDB;

CREATE INDEX idx_sessions_class_date ON attendance_sessions(class_id, session_date);
CREATE INDEX idx_sessions_teacher_id ON attendance_sessions(teacher_id);
CREATE INDEX idx_sessions_date ON attendance_sessions(session_date);

-- ----------------------------------------------------------------------------
-- 6. ATTENDANCE RECORDS TABLE
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS attendance_records (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    record_uid VARCHAR(64) NOT NULL,
    session_id BIGINT NOT NULL,
    student_id BIGINT NOT NULL,
    class_id BIGINT NOT NULL,
    attendance_date DATE NOT NULL,
    status ENUM('PRESENT', 'ABSENT', 'LATE', 'EXCUSED') NOT NULL,
    marked_by BIGINT NULL,
    marked_mode ENUM('MANUAL', 'QR') NOT NULL DEFAULT 'MANUAL',
    client_created_at TIMESTAMP NULL,
    sync_status ENUM('SYNCED', 'PENDING', 'FAILED') NOT NULL DEFAULT 'SYNCED',
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT uk_records_uid UNIQUE (record_uid),
    CONSTRAINT uk_records_session_student UNIQUE (session_id, student_id),
    CONSTRAINT fk_records_session FOREIGN KEY (session_id) REFERENCES attendance_sessions(id) ON DELETE CASCADE,
    CONSTRAINT fk_records_student FOREIGN KEY (student_id) REFERENCES students(id) ON DELETE CASCADE,
    CONSTRAINT fk_records_class FOREIGN KEY (class_id) REFERENCES classes(id) ON DELETE CASCADE,
    CONSTRAINT fk_records_marked_by FOREIGN KEY (marked_by) REFERENCES users(id) ON DELETE SET NULL
) ENGINE=InnoDB;

CREATE INDEX idx_records_date_class ON attendance_records(attendance_date, class_id);
CREATE INDEX idx_records_student_date ON attendance_records(student_id, attendance_date);
CREATE INDEX idx_records_session_id ON attendance_records(session_id);
