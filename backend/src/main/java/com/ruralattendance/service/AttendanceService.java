package com.ruralattendance.service;

import com.ruralattendance.dto.*;
import com.ruralattendance.entity.*;
import com.ruralattendance.exception.BadRequestException;
import com.ruralattendance.exception.DuplicateResourceException;
import com.ruralattendance.exception.ForbiddenActionException;
import com.ruralattendance.exception.ResourceNotFoundException;
import com.ruralattendance.repository.*;
import com.ruralattendance.security.SecurityUtils;
import org.springframework.stereotype.Service;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.TransactionDefinition;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionTemplate;

import java.time.Instant;
import java.time.LocalDate;
import java.util.*;

@Service
public class AttendanceService {

    private final AttendanceSessionRepository sessionRepository;
    private final AttendanceRecordRepository recordRepository;
    private final SchoolClassRepository classRepository;
    private final TeacherRepository teacherRepository;
    private final StudentRepository studentRepository;
    private final StudentService studentService;
    private final SecurityUtils securityUtils;
    private final TransactionTemplate requiresNewTx;

    public AttendanceService(
            AttendanceSessionRepository sessionRepository,
            AttendanceRecordRepository recordRepository,
            SchoolClassRepository classRepository,
            TeacherRepository teacherRepository,
            StudentRepository studentRepository,
            StudentService studentService,
            SecurityUtils securityUtils,
            PlatformTransactionManager transactionManager) {
        this.sessionRepository = sessionRepository;
        this.recordRepository = recordRepository;
        this.classRepository = classRepository;
        this.teacherRepository = teacherRepository;
        this.studentRepository = studentRepository;
        this.studentService = studentService;
        this.securityUtils = securityUtils;
        this.requiresNewTx = new TransactionTemplate(transactionManager);
        this.requiresNewTx.setPropagationBehavior(TransactionDefinition.PROPAGATION_REQUIRES_NEW);
    }

    @Transactional
    public SessionDto createSession(CreateSessionRequest request) {
        User currentUser = securityUtils.getCurrentUser();
        SchoolClass sc = classRepository.findWithTeacherById(request.getClassId())
                .orElseThrow(() -> new ResourceNotFoundException("Class not found with ID: " + request.getClassId()));
        ensureClassAccess(sc, currentUser);

        if (request.getSessionUid() != null && !request.getSessionUid().isBlank()) {
            Optional<AttendanceSession> existing = sessionRepository.findBySessionUid(request.getSessionUid().trim());
            if (existing.isPresent()) {
                return toSessionDto(existing.get());
            }
        }

        Teacher teacher = resolveSessionTeacher(currentUser, sc);

        AttendanceSession session = new AttendanceSession();
        String uid = (request.getSessionUid() != null && !request.getSessionUid().isBlank())
                ? request.getSessionUid().trim()
                : "SES-" + request.getSessionDate() + "-C" + sc.getId() + "-" + UUID.randomUUID().toString().substring(0, 6).toUpperCase();
        session.setSessionUid(uid);
        session.setSchoolClass(sc);
        session.setTeacher(teacher);
        session.setSessionDate(request.getSessionDate());
        session.setMode(request.getMode() != null ? request.getMode() : AttendanceMode.MANUAL);
        session.setStatus(SessionStatus.OPEN);
        session.setNotes(request.getNotes() != null ? request.getNotes().trim() : null);

        return toSessionDto(sessionRepository.save(session));
    }

    @Transactional(readOnly = true)
    public List<SessionDto> getSessions(Long classId, LocalDate date) {
        User currentUser = securityUtils.getCurrentUser();
        List<AttendanceSession> sessions;

        if (currentUser.getRole() == Role.ADMIN) {
            if (classId != null) {
                sessions = sessionRepository.findBySchoolClassIdOrderBySessionDateDescIdDesc(classId);
            } else if (date != null) {
                sessions = sessionRepository.findBySessionDateOrderByIdDesc(date);
            } else {
                sessions = sessionRepository.findAllByOrderBySessionDateDescIdDesc();
            }
        } else {
            Teacher teacher = teacherRepository.findByUserId(currentUser.getId())
                    .orElseThrow(() -> new ResourceNotFoundException("Teacher profile not found"));
            List<Long> assignedClassIds = classRepository.findByTeacherIdOrderByClassNameAscSectionAsc(teacher.getId())
                    .stream().map(SchoolClass::getId).toList();
            if (assignedClassIds.isEmpty()) {
                return List.of();
            }
            if (classId != null) {
                if (!assignedClassIds.contains(classId)) {
                    throw new ForbiddenActionException("You are not assigned to this class");
                }
                sessions = sessionRepository.findBySchoolClassIdOrderBySessionDateDescIdDesc(classId);
            } else {
                sessions = sessionRepository.findBySchoolClassIdInOrderBySessionDateDescIdDesc(assignedClassIds);
            }
        }

        if (date != null) {
            sessions = sessions.stream().filter(s -> date.equals(s.getSessionDate())).toList();
        }
        return sessions.stream().map(this::toSessionDto).toList();
    }

    @Transactional(readOnly = true)
    public SessionDto getSessionById(Long id) {
        AttendanceSession session = sessionRepository.findWithDetailsById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Attendance session not found with ID: " + id));
        ensureClassAccess(session.getSchoolClass(), securityUtils.getCurrentUser());
        return toSessionDto(session);
    }

    @Transactional(readOnly = true)
    public List<AttendanceRecordDto> getSessionRecords(Long sessionId) {
        AttendanceSession session = sessionRepository.findWithDetailsById(sessionId)
                .orElseThrow(() -> new ResourceNotFoundException("Attendance session not found with ID: " + sessionId));
        ensureClassAccess(session.getSchoolClass(), securityUtils.getCurrentUser());
        return recordRepository.findBySessionIdOrderByStudentRollNumberAsc(sessionId)
                .stream().map(this::toRecordDto).toList();
    }

    @Transactional
    public AttendanceRecordDto markAttendance(MarkAttendanceRequest request) {
        User currentUser = securityUtils.getCurrentUser();
        AttendanceSession session = sessionRepository.findWithDetailsById(request.getSessionId())
                .orElseThrow(() -> new ResourceNotFoundException("Attendance session not found with ID: " + request.getSessionId()));
        ensureClassAccess(session.getSchoolClass(), currentUser);

        if (request.getRecordUid() != null && !request.getRecordUid().isBlank()) {
            Optional<AttendanceRecord> existingByUid = recordRepository.findByRecordUid(request.getRecordUid().trim());
            if (existingByUid.isPresent()) {
                return toRecordDto(existingByUid.get());
            }
        }

        Student student = resolveStudent(request);
        if (!student.getSchoolClass().getId().equals(session.getSchoolClass().getId())) {
            throw new BadRequestException("Student " + student.getFullName() + " (" + student.getRollNumber()
                    + ") belongs to " + student.getSchoolClass().getClassName() + "-" + student.getSection()
                    + ", not " + session.getSchoolClass().getClassName() + "-" + session.getSchoolClass().getSection());
        }

        Optional<AttendanceRecord> existing = recordRepository.findBySessionIdAndStudentId(session.getId(), student.getId());
        if (existing.isPresent()) {
            if (!request.isAllowUpdate()) {
                throw new DuplicateResourceException("Attendance already marked for " + student.getFullName()
                        + " (Roll: " + student.getRollNumber() + ") in this session.");
            }
            AttendanceRecord record = existing.get();
            record.setStatus(request.getStatus());
            record.setMarkedBy(currentUser);
            record.setMarkedMode(request.getMarkedMode() != null ? request.getMarkedMode() : session.getMode());
            return toRecordDto(recordRepository.save(record));
        }

        AttendanceRecord record = new AttendanceRecord();
        record.setRecordUid(request.getRecordUid() != null && !request.getRecordUid().isBlank()
                ? request.getRecordUid().trim()
                : "REC-" + UUID.randomUUID().toString().toUpperCase());
        record.setSession(session);
        record.setStudent(student);
        record.setSchoolClass(session.getSchoolClass());
        record.setAttendanceDate(session.getSessionDate());
        record.setStatus(request.getStatus());
        record.setMarkedBy(currentUser);
        record.setMarkedMode(request.getMarkedMode() != null ? request.getMarkedMode() : session.getMode());
        record.setClientCreatedAt(request.getClientCreatedAt() != null ? request.getClientCreatedAt() : Instant.now());
        record.setSyncStatus(SyncStatus.SYNCED);

        return toRecordDto(recordRepository.save(record));
    }

    @Transactional
    public List<AttendanceRecordDto> bulkMarkAttendance(BulkMarkAttendanceRequest request) {
        User currentUser = securityUtils.getCurrentUser();
        AttendanceSession session = sessionRepository.findWithDetailsById(request.getSessionId())
                .orElseThrow(() -> new ResourceNotFoundException("Attendance session not found with ID: " + request.getSessionId()));
        ensureClassAccess(session.getSchoolClass(), currentUser);

        List<AttendanceRecordDto> saved = new ArrayList<>();
        for (BulkMarkAttendanceRequest.Entry entry : request.getEntries()) {
            Student student = studentRepository.findWithClassById(entry.getStudentId())
                    .orElseThrow(() -> new ResourceNotFoundException("Student not found with ID: " + entry.getStudentId()));
            if (!student.getSchoolClass().getId().equals(session.getSchoolClass().getId())) {
                throw new BadRequestException("Student " + student.getFullName() + " does not belong to this class");
            }

            AttendanceRecord record = recordRepository.findBySessionIdAndStudentId(session.getId(), student.getId())
                    .orElseGet(AttendanceRecord::new);

            if (record.getId() == null) {
                record.setRecordUid(entry.getRecordUid() != null && !entry.getRecordUid().isBlank()
                        ? entry.getRecordUid().trim()
                        : "REC-" + UUID.randomUUID().toString().toUpperCase());
                record.setSession(session);
                record.setStudent(student);
                record.setSchoolClass(session.getSchoolClass());
                record.setAttendanceDate(session.getSessionDate());
                record.setClientCreatedAt(Instant.now());
            }
            record.setStatus(entry.getStatus());
            record.setMarkedBy(currentUser);
            record.setMarkedMode(entry.getMarkedMode() != null ? entry.getMarkedMode() : session.getMode());
            record.setSyncStatus(SyncStatus.SYNCED);
            saved.add(toRecordDto(recordRepository.save(record)));
        }

        if (request.isSubmitSession()) {
            session.setStatus(SessionStatus.SUBMITTED);
            sessionRepository.save(session);
        }

        return saved;
    }

    @Transactional
    public SessionDto submitSession(Long sessionId) {
        User currentUser = securityUtils.getCurrentUser();
        AttendanceSession session = sessionRepository.findWithDetailsById(sessionId)
                .orElseThrow(() -> new ResourceNotFoundException("Attendance session not found with ID: " + sessionId));
        ensureClassAccess(session.getSchoolClass(), currentUser);
        session.setStatus(SessionStatus.SUBMITTED);
        return toSessionDto(sessionRepository.save(session));
    }

    @Transactional(readOnly = true)
    public List<AttendanceRecordDto> getAttendanceByDate(LocalDate date, Long classId) {
        User currentUser = securityUtils.getCurrentUser();
        List<AttendanceRecord> records;

        if (currentUser.getRole() == Role.ADMIN) {
            records = (classId != null)
                    ? recordRepository.findByAttendanceDateAndSchoolClassIdOrderByStudentRollNumberAsc(date, classId)
                    : recordRepository.findByAttendanceDateOrderBySchoolClassIdAscStudentRollNumberAsc(date);
        } else {
            List<Long> assignedIds = getAssignedClassIdsForUser(currentUser);
            if (assignedIds.isEmpty()) {
                return List.of();
            }
            if (classId != null) {
                if (!assignedIds.contains(classId)) {
                    throw new ForbiddenActionException("You are not assigned to this class");
                }
                records = recordRepository.findByAttendanceDateAndSchoolClassIdOrderByStudentRollNumberAsc(date, classId);
            } else {
                records = recordRepository.findByAttendanceDateAndSchoolClassIdInOrderBySchoolClassIdAscStudentRollNumberAsc(date, assignedIds);
            }
        }
        return records.stream().map(this::toRecordDto).toList();
    }

    @Transactional(readOnly = true)
    public List<AttendanceRecordDto> getAttendanceByClass(Long classId) {
        SchoolClass sc = classRepository.findWithTeacherById(classId)
                .orElseThrow(() -> new ResourceNotFoundException("Class not found with ID: " + classId));
        ensureClassAccess(sc, securityUtils.getCurrentUser());
        return recordRepository.findByAttendanceDateBetweenAndSchoolClassIdOrderByAttendanceDateAsc(
                        LocalDate.now().minusDays(90), LocalDate.now().plusDays(1), classId)
                .stream().map(this::toRecordDto).toList();
    }

    @Transactional(readOnly = true)
    public StudentHistoryDto getStudentHistory(Long studentId) {
        Student student = studentRepository.findWithClassById(studentId)
                .orElseThrow(() -> new ResourceNotFoundException("Student not found with ID: " + studentId));
        ensureClassAccess(student.getSchoolClass(), securityUtils.getCurrentUser());

        List<AttendanceRecordDto> history = recordRepository.findByStudentIdOrderByAttendanceDateDesc(studentId)
                .stream().map(this::toRecordDto).toList();

        long total = history.size();
        long present = history.stream().filter(r -> r.getStatus() == AttendanceStatus.PRESENT).count();
        long absent = history.stream().filter(r -> r.getStatus() == AttendanceStatus.ABSENT).count();
        long late = history.stream().filter(r -> r.getStatus() == AttendanceStatus.LATE).count();
        long excused = history.stream().filter(r -> r.getStatus() == AttendanceStatus.EXCUSED).count();
        double pct = total == 0 ? 0.0 : Math.round(((present + late) * 1000.0) / total) / 10.0;

        StudentHistoryDto dto = new StudentHistoryDto();
        dto.setStudent(studentService.toDto(student));
        dto.setTotalDays(total);
        dto.setPresentDays(present);
        dto.setAbsentDays(absent);
        dto.setLateDays(late);
        dto.setExcusedDays(excused);
        dto.setAttendancePercentage(pct);
        dto.setHistory(history);
        return dto;
    }

    /**
     * Idempotent offline synchronization endpoint.
     * Processes each session and record in its own isolated transaction so partial failures
     * do not roll back valid records.
     */
    public OfflineSyncResponse syncOfflineAttendance(OfflineSyncRequest request) {
        User currentUser = securityUtils.getCurrentUser();
        OfflineSyncResponse response = new OfflineSyncResponse();

        List<OfflineSyncRequest.OfflineSessionItem> sessions = request.getSessions() != null
                ? request.getSessions() : List.of();
        List<OfflineSyncRequest.OfflineRecordItem> records = request.getRecords() != null
                ? request.getRecords() : List.of();

        response.setTotalSessionsReceived(sessions.size());
        response.setTotalRecordsReceived(records.size());

        int sessionsSynced = 0;
        for (OfflineSyncRequest.OfflineSessionItem item : sessions) {
            OfflineSyncResponse.SessionSyncResult res = syncSingleSession(item, currentUser);
            response.getSessionResults().add(res);
            if ("SYNCED".equals(res.getStatus())) {
                sessionsSynced++;
            }
        }
        response.setSessionsSynced(sessionsSynced);

        int recSynced = 0;
        int recDup = 0;
        int recFail = 0;
        for (OfflineSyncRequest.OfflineRecordItem item : records) {
            OfflineSyncResponse.RecordSyncResult res = syncSingleRecord(item, currentUser);
            response.getRecordResults().add(res);
            switch (res.getStatus()) {
                case "SYNCED" -> recSynced++;
                case "DUPLICATE_IGNORED" -> recDup++;
                default -> recFail++;
            }
        }
        response.setRecordsSynced(recSynced);
        response.setRecordsDuplicateIgnored(recDup);
        response.setRecordsFailed(recFail);

        return response;
    }

    private OfflineSyncResponse.SessionSyncResult syncSingleSession(
            OfflineSyncRequest.OfflineSessionItem item, User currentUser) {
        try {
            AttendanceSession saved = requiresNewTx.execute(status -> {
                SchoolClass sc = classRepository.findWithTeacherById(item.getClassId())
                        .orElseThrow(() -> new ResourceNotFoundException("Class not found: " + item.getClassId()));
                ensureClassAccess(sc, currentUser);

                Optional<AttendanceSession> existing = sessionRepository.findBySessionUid(item.getSessionUid().trim());
                if (existing.isPresent()) {
                    AttendanceSession s = existing.get();
                    if (item.getStatus() == SessionStatus.SUBMITTED && s.getStatus() != SessionStatus.SUBMITTED) {
                        s.setStatus(SessionStatus.SUBMITTED);
                        return sessionRepository.save(s);
                    }
                    return s;
                }

                AttendanceSession session = new AttendanceSession();
                session.setSessionUid(item.getSessionUid().trim());
                session.setSchoolClass(sc);
                session.setTeacher(resolveSessionTeacher(currentUser, sc));
                session.setSessionDate(item.getSessionDate());
                session.setMode(item.getMode() != null ? item.getMode() : AttendanceMode.MANUAL);
                session.setStatus(item.getStatus() != null ? item.getStatus() : SessionStatus.OPEN);
                session.setNotes(item.getNotes());
                return sessionRepository.save(session);
            });
            return new OfflineSyncResponse.SessionSyncResult(
                    item.getSessionUid(), saved != null ? saved.getId() : null, "SYNCED", "Session synchronized");
        } catch (Exception ex) {
            return new OfflineSyncResponse.SessionSyncResult(
                    item.getSessionUid(), null, "FAILED", ex.getMessage());
        }
    }

    private OfflineSyncResponse.RecordSyncResult syncSingleRecord(
            OfflineSyncRequest.OfflineRecordItem item, User currentUser) {
        try {
            return requiresNewTx.execute(txStatus -> {
                // 1. Check idempotency by recordUid
                Optional<AttendanceRecord> byUid = recordRepository.findByRecordUid(item.getRecordUid().trim());
                if (byUid.isPresent()) {
                    return new OfflineSyncResponse.RecordSyncResult(
                            item.getRecordUid(), byUid.get().getId(), "DUPLICATE_IGNORED", "Already synchronized");
                }

                // 2. Resolve session (must exist from session sync or earlier online session)
                AttendanceSession session = sessionRepository.findBySessionUid(item.getSessionUid().trim())
                        .orElseThrow(() -> new ResourceNotFoundException("Session not found for UID: " + item.getSessionUid()));
                ensureClassAccess(session.getSchoolClass(), currentUser);

                // 3. Resolve student by studentUid or studentId
                Student student;
                if (item.getStudentUid() != null && !item.getStudentUid().isBlank()) {
                    student = studentRepository.findByStudentUid(item.getStudentUid().trim())
                            .orElseThrow(() -> new ResourceNotFoundException("Student not found for UID: " + item.getStudentUid()));
                } else if (item.getStudentId() != null) {
                    student = studentRepository.findWithClassById(item.getStudentId())
                            .orElseThrow(() -> new ResourceNotFoundException("Student not found for ID: " + item.getStudentId()));
                } else {
                    throw new BadRequestException("Either studentId or studentUid must be provided");
                }

                // 4. Validate class membership
                if (!student.getSchoolClass().getId().equals(session.getSchoolClass().getId())) {
                    throw new BadRequestException("Student " + student.getFullName() + " does not belong to session class");
                }

                // 5. Check duplicate (session_id, student_id)
                Optional<AttendanceRecord> bySessionStudent =
                        recordRepository.findBySessionIdAndStudentId(session.getId(), student.getId());
                if (bySessionStudent.isPresent()) {
                    AttendanceRecord existing = bySessionStudent.get();
                    Instant incomingTime = item.getClientCreatedAt();
                    Instant existingTime = existing.getClientCreatedAt();
                    if (incomingTime != null && (existingTime == null || incomingTime.isAfter(existingTime))) {
                        existing.setStatus(item.getStatus());
                        existing.setMarkedBy(currentUser);
                        existing.setMarkedMode(item.getMarkedMode() != null ? item.getMarkedMode() : session.getMode());
                        existing.setClientCreatedAt(incomingTime);
                        existing.setSyncStatus(SyncStatus.SYNCED);
                        recordRepository.save(existing);
                        return new OfflineSyncResponse.RecordSyncResult(
                                item.getRecordUid(), existing.getId(), "SYNCED", "Updated newer offline entry");
                    }
                    return new OfflineSyncResponse.RecordSyncResult(
                            item.getRecordUid(), existing.getId(), "DUPLICATE_IGNORED", "Duplicate entry for student in session");
                }

                // 6. Persist new record
                AttendanceRecord record = new AttendanceRecord();
                record.setRecordUid(item.getRecordUid().trim());
                record.setSession(session);
                record.setStudent(student);
                record.setSchoolClass(session.getSchoolClass());
                record.setAttendanceDate(item.getAttendanceDate() != null ? item.getAttendanceDate() : session.getSessionDate());
                record.setStatus(item.getStatus());
                record.setMarkedBy(currentUser);
                record.setMarkedMode(item.getMarkedMode() != null ? item.getMarkedMode() : session.getMode());
                record.setClientCreatedAt(item.getClientCreatedAt() != null ? item.getClientCreatedAt() : Instant.now());
                record.setSyncStatus(SyncStatus.SYNCED);
                AttendanceRecord saved = recordRepository.save(record);

                return new OfflineSyncResponse.RecordSyncResult(
                        item.getRecordUid(), saved.getId(), "SYNCED", "Record synchronized");
            });
        } catch (Exception ex) {
            return new OfflineSyncResponse.RecordSyncResult(
                    item.getRecordUid(), null, "FAILED", ex.getMessage());
        }
    }

    private Student resolveStudent(MarkAttendanceRequest request) {
        if (request.getQrPayload() != null && !request.getQrPayload().isBlank()) {
            String raw = request.getQrPayload().trim();
            String uid = raw.startsWith(StudentService.QR_PREFIX)
                    ? raw.substring(StudentService.QR_PREFIX.length()).trim()
                    : raw;
            return studentRepository.findByStudentUid(uid)
                    .orElseThrow(() -> new ResourceNotFoundException("Invalid QR code: student not found for payload " + raw));
        }
        if (request.getStudentUid() != null && !request.getStudentUid().isBlank()) {
            return studentRepository.findByStudentUid(request.getStudentUid().trim())
                    .orElseThrow(() -> new ResourceNotFoundException("Student not found with UID: " + request.getStudentUid()));
        }
        if (request.getStudentId() != null) {
            return studentRepository.findWithClassById(request.getStudentId())
                    .orElseThrow(() -> new ResourceNotFoundException("Student not found with ID: " + request.getStudentId()));
        }
        throw new BadRequestException("Provide studentId, studentUid, or qrPayload");
    }

    private Teacher resolveSessionTeacher(User currentUser, SchoolClass sc) {
        if (currentUser.getRole() == Role.TEACHER) {
            return teacherRepository.findByUserId(currentUser.getId()).orElse(sc.getTeacher());
        }
        return sc.getTeacher();
    }

    public void ensureClassAccess(SchoolClass sc, User user) {
        if (user.getRole() == Role.ADMIN) {
            return;
        }
        if (sc.getTeacher() == null || !sc.getTeacher().getUser().getId().equals(user.getId())) {
            throw new ForbiddenActionException("You are not assigned to class " + sc.getClassName() + " - " + sc.getSection());
        }
    }

    public List<Long> getAssignedClassIdsForUser(User user) {
        Teacher teacher = teacherRepository.findByUserId(user.getId())
                .orElseThrow(() -> new ResourceNotFoundException("Teacher profile not found"));
        return classRepository.findByTeacherIdOrderByClassNameAscSectionAsc(teacher.getId())
                .stream().map(SchoolClass::getId).toList();
    }

    public SessionDto toSessionDto(AttendanceSession s) {
        SessionDto dto = new SessionDto();
        dto.setId(s.getId());
        dto.setSessionUid(s.getSessionUid());
        dto.setClassId(s.getSchoolClass().getId());
        dto.setClassName(s.getSchoolClass().getClassName());
        dto.setSection(s.getSchoolClass().getSection());
        if (s.getTeacher() != null) {
            dto.setTeacherId(s.getTeacher().getId());
            dto.setTeacherName(s.getTeacher().getUser().getFullName());
        }
        dto.setSessionDate(s.getSessionDate());
        dto.setMode(s.getMode());
        dto.setStatus(s.getStatus());
        dto.setNotes(s.getNotes());
        dto.setMarkedCount(recordRepository.countBySessionId(s.getId()));
        dto.setTotalStudents(studentRepository.countBySchoolClassId(s.getSchoolClass().getId()));
        dto.setCreatedAt(s.getCreatedAt());
        return dto;
    }

    public AttendanceRecordDto toRecordDto(AttendanceRecord r) {
        AttendanceRecordDto dto = new AttendanceRecordDto();
        dto.setId(r.getId());
        dto.setRecordUid(r.getRecordUid());
        dto.setSessionId(r.getSession().getId());
        dto.setSessionUid(r.getSession().getSessionUid());
        dto.setStudentId(r.getStudent().getId());
        dto.setStudentUid(r.getStudent().getStudentUid());
        dto.setStudentName(r.getStudent().getFullName());
        dto.setRollNumber(r.getStudent().getRollNumber());
        dto.setClassId(r.getSchoolClass().getId());
        dto.setClassName(r.getSchoolClass().getClassName());
        dto.setSection(r.getSchoolClass().getSection());
        dto.setAttendanceDate(r.getAttendanceDate());
        dto.setStatus(r.getStatus());
        if (r.getMarkedBy() != null) {
            dto.setMarkedById(r.getMarkedBy().getId());
            dto.setMarkedByName(r.getMarkedBy().getFullName());
        }
        dto.setMarkedMode(r.getMarkedMode());
        dto.setClientCreatedAt(r.getClientCreatedAt());
        dto.setSyncStatus(r.getSyncStatus());
        dto.setCreatedAt(r.getCreatedAt());
        return dto;
    }
}
