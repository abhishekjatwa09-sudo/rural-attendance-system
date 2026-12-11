# Automated Attendance System for Rural Schools (SIH25012) — Technical Documentation

---

## 1. Project Introduction
**GramShiksha** (`rural-attendance-system`, Project ID: **SIH25012**) is a full-stack, offline-first web and Progressive Web Application (PWA) built to digitize daily attendance tracking in rural schools where internet connectivity is intermittent or unavailable. Teachers can mark attendance using student QR ID cards or manual roll-call even with zero network connectivity; records are persisted reliably in browser **IndexedDB** and automatically synchronized with a **Spring Boot + MySQL** backend when connectivity returns.

---

## 2. Problem Statement
Rural schools often rely on paper attendance registers that are prone to damage, manual calculation errors, delayed monthly reporting to block/district education offices, and proxy attendance. Existing cloud-only digital attendance portals fail in rural regions due to frequent network blackouts, high mobile data usage, and lack of offline-safe synchronization.

---

## 3. Objectives
1. Provide a lightweight, mobile-friendly attendance portal accessible on low-cost smartphones and school computers.
2. Enable **100% offline attendance marking** (both QR scanning and manual roll call) using **IndexedDB** and **Service Workers (PWA)**.
3. Guarantee zero data loss across page refreshes or browser restarts and prevent duplicate entries via **idempotent synchronization** (`session_uid`, `record_uid`, and database unique constraints).
4. Automate QR ID card generation and validation for rapid classroom roll call.
5. Deliver role-based security (Admin & Teacher) with BCrypt password hashing and JWT authentication.
6. Generate Daily, Monthly, Class-wise, and Student-wise attendance reports with printable views and CSV export.

---

## 4. Proposed Solution
A decoupled three-tier architecture:
- **Presentation & Offline Layer (React + Vite + Tailwind CSS + IndexedDB + Service Worker):** Caches the application shell and class/student rosters locally. Manages a transactional queue (`PENDING`, `SYNCING`, `SYNCED`, `FAILED`) in IndexedDB and listens to browser `online`/`offline` events to trigger synchronization automatically.
- **Application & Security Layer (Java 17 + Spring Boot + Spring Security + JWT):** Exposes RESTful APIs with stateless JWT authentication, BCrypt credential verification, role-based access control (`ADMIN` / `TEACHER`), class-membership validation, and isolated `REQUIRES_NEW` batch synchronization.
- **Persistence Layer (MySQL 8.0 + Hibernate ORM):** Normalized relational schema enforcing referential integrity and uniqueness constraints (`uk_sessions_uid`, `uk_records_uid`, `uk_records_session_student`).

---

## 5. Hardware and Software Requirements

### Hardware Requirements (Minimum)
- **Client Device:** Any smartphone (2 GB RAM, Android 8+ / iOS) or school PC/laptop (4 GB RAM) with a modern browser and optional camera for QR scanning.
- **Server (Local/Cloud):** 1 vCPU, 512 MB–1 GB RAM (Docker container on Render / cloud VM), 1 GB storage.

### Software Requirements
- **Frontend:** React 18, Vite 6, Tailwind CSS 3, Axios, React Router 7, `qrcode.react`, `html5-qrcode`, `idb`, `lucide-react`.
- **Backend:** Java 17 (Temurin JDK), Spring Boot 4.0.8 (Web MVC, Data JPA, Security, Validation), Maven 3.9+, JJWT 0.12.6.
- **Database:** MySQL 8.0+.
- **Deployment:** Docker (Render Web Service), Render Static Site / Vercel, Hosted MySQL (Aiven / Railway / TiDB Cloud).

---

## 6. System Architecture

```mermaid
flowchart LR
    U["Teacher / Admin Browser (PWA)"] -->|"App Shell Cache"| SW["Service Worker (sw.js)"]
    U -->|"Offline Queue & Roster"| IDB["Browser IndexedDB"]
    U -->|"REST API + JWT (HTTPS)"| API["Spring Boot REST Controllers"]
    IDB -->|"Auto-Sync on Reconnect"| API
    API --> SEC["Spring Security + JWT Filter"]
    SEC --> SVC["Service Layer (Auth, Student, Class, Attendance, Reports)"]
    SVC --> JPA["Spring Data JPA / Hibernate"]
    JPA --> DB[("MySQL 8.0 Database")]
```

---

## 7. Use Case Diagram

```mermaid
flowchart TB
    Admin["Administrator (Principal)"]
    Teacher["Teacher"]

    Admin --> UC1["Manage Teachers (CRUD)"]
    Admin --> UC2["Manage Students & QR IDs (CRUD)"]
    Admin --> UC3["Manage Classes & Assign Teachers"]
    Admin --> UC4["View School-Wide Reports & CSV"]

    Teacher --> UC5["View Assigned Classes & Students"]
    Teacher --> UC6["Create Attendance Session (Online/Offline)"]
    Teacher --> UC7["Scan Student QR Codes / Manual Roll Call"]
    Teacher --> UC8["Verify & Submit Attendance"]
    Teacher --> UC9["Auto-Sync Offline IndexedDB Queue"]
    Teacher --> UC10["View Class Reports & Student History"]
```

---

## 8. Entity-Relationship (ER) Diagram

```mermaid
erDiagram
    USERS ||--o| TEACHERS : "has profile"
    TEACHERS ||--o{ CLASSES : "assigned to"
    CLASSES ||--o{ STUDENTS : "enrolls"
    CLASSES ||--o{ ATTENDANCE_SESSIONS : "has"
    TEACHERS ||--o{ ATTENDANCE_SESSIONS : "conducts"
    ATTENDANCE_SESSIONS ||--o{ ATTENDANCE_RECORDS : "contains"
    STUDENTS ||--o{ ATTENDANCE_RECORDS : "recorded in"
    USERS ||--o{ ATTENDANCE_RECORDS : "marked by"

    USERS {
        bigint id PK
        varchar username UK
        varchar email UK
        varchar password_hash
        varchar full_name
        enum role
        boolean active
    }
    TEACHERS {
        bigint id PK
        bigint user_id FK
        varchar employee_code UK
        varchar phone
        varchar subject_specialization
    }
    CLASSES {
        bigint id PK
        varchar class_name
        varchar section
        varchar academic_year
        bigint teacher_id FK
    }
    STUDENTS {
        bigint id PK
        varchar student_uid UK
        varchar roll_number
        varchar full_name
        bigint class_id FK
        varchar section
        enum gender
    }
    ATTENDANCE_SESSIONS {
        bigint id PK
        varchar session_uid UK
        bigint class_id FK
        bigint teacher_id FK
        date session_date
        enum mode
        enum status
    }
    ATTENDANCE_RECORDS {
        bigint id PK
        varchar record_uid UK
        bigint session_id FK
        bigint student_id FK
        bigint class_id FK
        date attendance_date
        enum status
        bigint marked_by FK
        enum marked_mode
        enum sync_status
    }
```

---

## 9. Class Diagram (Backend Domain & Services)

```mermaid
classDiagram
    class User {
        +Long id
        +String username
        +String email
        +String passwordHash
        +Role role
        +boolean active
    }
    class Teacher {
        +Long id
        +String employeeCode
        +String subjectSpecialization
    }
    class SchoolClass {
        +Long id
        +String className
        +String section
        +String academicYear
    }
    class Student {
        +Long id
        +String studentUid
        +String rollNumber
        +String fullName
        +Gender gender
    }
    class AttendanceSession {
        +Long id
        +String sessionUid
        +LocalDate sessionDate
        +AttendanceMode mode
        +SessionStatus status
    }
    class AttendanceRecord {
        +Long id
        +String recordUid
        +AttendanceStatus status
        +AttendanceMode markedMode
        +SyncStatus syncStatus
    }
    class AttendanceService {
        +createSession()
        +markAttendance()
        +bulkMarkAttendance()
        +submitSession()
        +syncOfflineAttendance()
    }
    class ReportService {
        +getDashboardStats()
        +getDailyReport()
        +getMonthlyReport()
    }
    User "1" -- "0..1" Teacher
    Teacher "1" -- "0..*" SchoolClass
    SchoolClass "1" -- "0..*" Student
    AttendanceSession "1" -- "0..*" AttendanceRecord
    AttendanceService ..> AttendanceSession
    AttendanceService ..> AttendanceRecord
    ReportService ..> AttendanceRecord
```

---

## 10. Data Flow Diagram (DFD)

### Level 0 (Context DFD)
```mermaid
flowchart LR
    A["Admin / Teacher"] -->|"Login, Student/Class Data, Attendance Scans"| P(("0. Rural School Attendance System"))
    P -->|"QR ID Cards, Sync Status, Daily & Monthly Reports"| A
    P <-->|"SQL Read/Write"| D[("MySQL Database")]
    P <-->|"Offline Cache & Queue"| L[("IndexedDB")]
```

### Level 1 (Offline Sync & Attendance Flow)
```mermaid
flowchart TD
    T["Teacher"] -->|"1. Login Online"| P1["1.0 Auth & Roster Cache"]
    P1 -->|"2. Store Classes & Students"| IDB[("IndexedDB")]
    T -->|"3. Mark QR / Manual Attendance Offline"| P2["2.0 Offline Attendance Capture"]
    P2 -->|"4. Save PENDING Record + UUID"| IDB
    IDB -->|"5. Connectivity Restored Event"| P3["3.0 Idempotent Sync Engine"]
    P3 -->|"6. POST /api/attendance/sync"| P4["4.0 Backend Validation & Persistence"]
    P4 -->|"7. Commit Valid Rows"| DB[("MySQL")]
    P4 -->|"8. Confirmed SYNCED / FAILED Status"| P3
    P3 -->|"9. Update Local Record Status"| IDB
```

---

## 11. Database Schema Summary
See [`database/schema.sql`](../database/schema.sql) and [`database/sample-data.sql`](../database/sample-data.sql).
- `users`: Stores credentials (BCrypt), role (`ADMIN`/`TEACHER`), and account state.
- `teachers`: Teacher metadata linked 1:1 to `users`.
- `classes`: Academic class/section records with optional assigned `teacher_id`.
- `students`: Enrolled students with unique `student_uid` (used in QR payload `SIH25012:STU:<student_uid>`) and unique `(class_id, roll_number)`.
- `attendance_sessions`: Daily sessions uniquely keyed by `session_uid`.
- `attendance_records`: Individual student marks uniquely keyed by `record_uid` and `(session_id, student_id)`.

---

## 12. REST API Documentation

| Module | Method | Endpoint | Access | Description |
|---|---|---|---|---|
| Health | `GET` | `/api/health` | Public | Health check for Render |
| Auth | `POST` | `/api/auth/login` | Public | Authenticate & receive JWT |
| Auth | `POST` | `/api/auth/logout` | Authenticated | Confirm sign-out |
| Auth | `GET` / `PUT` | `/api/auth/profile` | Authenticated | View / update profile |
| Auth | `POST` | `/api/auth/change-password` | Authenticated | Change BCrypt password |
| Students | `GET` | `/api/students?classId=&search=` | Admin, Teacher (scoped) | List/filter students |
| Students | `GET` | `/api/students/{id}` | Admin, Teacher (scoped) | Student details & QR payload |
| Students | `POST` / `PUT` / `DELETE` | `/api/students/**` | Admin only | Student CRUD |
| Classes | `GET` | `/api/classes` | Admin, Teacher (scoped) | List accessible classes |
| Classes | `POST` / `PUT` / `DELETE` | `/api/classes/**` | Admin only | Class CRUD |
| Teachers | `GET` / `POST` / `PUT` / `DELETE` | `/api/teachers/**` | Admin only | Teacher CRUD |
| Attendance | `POST` / `GET` | `/api/attendance/sessions` | Admin, Teacher (scoped) | Create or list sessions |
| Attendance | `GET` | `/api/attendance/sessions/{id}/records` | Admin, Teacher (scoped) | Get session records |
| Attendance | `POST` | `/api/attendance/sessions/{id}/submit` | Admin, Teacher (scoped) | Finalize session (`SUBMITTED`) |
| Attendance | `POST` | `/api/attendance/mark` | Admin, Teacher (scoped) | Mark single QR/manual entry |
| Attendance | `POST` | `/api/attendance/bulk-mark` | Admin, Teacher (scoped) | Save/submit bulk roll call |
| Attendance | `POST` | `/api/attendance/sync` | Admin, Teacher (scoped) | Idempotent offline batch sync |
| Attendance | `GET` | `/api/attendance/student/{id}/history` | Admin, Teacher (scoped) | Student attendance history |
| Reports | `GET` | `/api/reports/dashboard` | Admin, Teacher (scoped) | Dashboard KPIs & recent sessions |
| Reports | `GET` | `/api/reports/daily?date=&classId=` | Admin, Teacher (scoped) | Daily summary + records |
| Reports | `GET` | `/api/reports/monthly?year=&month=&classId=` | Admin, Teacher (scoped) | Monthly class & student stats |

---

## 13. Offline Login & QR Scanning Limitations
1. **Offline Login:** Plain-text passwords are never cached locally. Initial sign-in must happen while online so the server validates BCrypt credentials and issues a JWT. Once logged in, the JWT and roster stay cached in `localStorage` + `IndexedDB`, allowing offline work across page refreshes and browser restarts. If the JWT expires while offline, marking continues uninterrupted in IndexedDB and the app prompts for online re-authentication before syncing.
2. **QR Scanning:** Camera scanning requires HTTPS (or `localhost`) and user camera permission. On low-cost devices without autofocus or in low light, teachers can fall back to the manual QR UID input or manual roll-call mode.

---

## 14. Testing Documentation
- **Backend Unit & Security Tests (`backend/src/test`):**
  - `AttendanceServiceTest`: Verifies QR scan validation, cross-class rejection, duplicate scan blocking, teacher class-scope authorization, and idempotent partial-batch offline sync.
  - `SecurityAndControllerTest`: Verifies public `/api/health`, `401` on unauthenticated calls, `403` on teacher accessing Admin-only endpoints, and `200` for Admin.
- **Frontend Production Build (`npm run build`):** Verifies zero syntax/module bundling errors with Vite + Tailwind CSS.
- **Manual End-to-End Checklist:** Login (Admin & Teacher), CRUD for Teachers/Classes/Students, QR ID Card print, QR scan + duplicate rejection, DevTools Offline toggle + page refresh persistence + automatic reconnect sync, Daily/Monthly CSV export & print.

---

## 15. Future Enhancements
- SMS/WhatsApp alerts to parents on student absence.
- Multi-language UI (Hindi & regional languages) for rural teachers.
- Biometric / NFC smart-card integration alongside QR codes.
- Block/District-level aggregated analytics dashboard.
