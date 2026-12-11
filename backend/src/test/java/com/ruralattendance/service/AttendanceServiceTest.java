package com.ruralattendance.service;

import com.ruralattendance.dto.*;
import com.ruralattendance.entity.*;
import com.ruralattendance.exception.BadRequestException;
import com.ruralattendance.exception.DuplicateResourceException;
import com.ruralattendance.exception.ForbiddenActionException;
import com.ruralattendance.repository.*;
import com.ruralattendance.security.SecurityUtils;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.TransactionStatus;
import org.springframework.transaction.support.SimpleTransactionStatus;

import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class AttendanceServiceTest {

    @Mock private AttendanceSessionRepository sessionRepository;
    @Mock private AttendanceRecordRepository recordRepository;
    @Mock private SchoolClassRepository classRepository;
    @Mock private TeacherRepository teacherRepository;
    @Mock private StudentRepository studentRepository;
    @Mock private SecurityUtils securityUtils;
    @Mock private PlatformTransactionManager transactionManager;

    private AttendanceService attendanceService;

    private User teacherUser;
    private Teacher teacher;
    private SchoolClass class5A;
    private SchoolClass class6A;
    private Student studentIn5A;
    private Student studentIn6A;
    private AttendanceSession session5A;

    @BeforeEach
    void setUp() {
        StudentService studentService = new StudentService(studentRepository, classRepository, teacherRepository, securityUtils);
        lenient().when(transactionManager.getTransaction(any())).thenReturn(new SimpleTransactionStatus());
        attendanceService = new AttendanceService(
                sessionRepository, recordRepository, classRepository,
                teacherRepository, studentRepository, studentService,
                securityUtils, transactionManager
        );

        teacherUser = new User();
        teacherUser.setId(2L);
        teacherUser.setUsername("ramesh.sharma");
        teacherUser.setFullName("Ramesh Sharma");
        teacherUser.setRole(Role.TEACHER);

        teacher = new Teacher();
        teacher.setId(1L);
        teacher.setUser(teacherUser);
        teacher.setEmployeeCode("TCH-001");

        class5A = new SchoolClass();
        class5A.setId(1L);
        class5A.setClassName("Class 5");
        class5A.setSection("A");
        class5A.setTeacher(teacher);

        User otherUser = new User();
        otherUser.setId(3L);
        otherUser.setFullName("Sunita Devi");
        otherUser.setRole(Role.TEACHER);

        Teacher otherTeacher = new Teacher();
        otherTeacher.setId(2L);
        otherTeacher.setUser(otherUser);

        class6A = new SchoolClass();
        class6A.setId(2L);
        class6A.setClassName("Class 6");
        class6A.setSection("A");
        class6A.setTeacher(otherTeacher);

        studentIn5A = new Student();
        studentIn5A.setId(10L);
        studentIn5A.setStudentUid("STU-2026-0001");
        studentIn5A.setRollNumber("5A-01");
        studentIn5A.setFullName("Aarav Singh");
        studentIn5A.setSchoolClass(class5A);
        studentIn5A.setSection("A");
        studentIn5A.setGender(Gender.MALE);

        studentIn6A = new Student();
        studentIn6A.setId(20L);
        studentIn6A.setStudentUid("STU-2026-0007");
        studentIn6A.setRollNumber("6A-01");
        studentIn6A.setFullName("Aditya Tiwari");
        studentIn6A.setSchoolClass(class6A);
        studentIn6A.setSection("A");
        studentIn6A.setGender(Gender.MALE);

        session5A = new AttendanceSession();
        session5A.setId(100L);
        session5A.setSessionUid("SES-2026-12-11-C1");
        session5A.setSchoolClass(class5A);
        session5A.setTeacher(teacher);
        session5A.setSessionDate(LocalDate.of(2026, 12, 11));
        session5A.setMode(AttendanceMode.QR);
        session5A.setStatus(SessionStatus.OPEN);
    }

    @Test
    void qrScanMarksStudentPresentWhenInClass() {
        when(securityUtils.getCurrentUser()).thenReturn(teacherUser);
        when(sessionRepository.findWithDetailsById(100L)).thenReturn(Optional.of(session5A));
        when(studentRepository.findByStudentUid("STU-2026-0001")).thenReturn(Optional.of(studentIn5A));
        when(recordRepository.findBySessionIdAndStudentId(100L, 10L)).thenReturn(Optional.empty());
        when(recordRepository.save(any(AttendanceRecord.class))).thenAnswer(inv -> {
            AttendanceRecord r = inv.getArgument(0);
            r.setId(1L);
            return r;
        });

        MarkAttendanceRequest req = new MarkAttendanceRequest();
        req.setSessionId(100L);
        req.setQrPayload("SIH25012:STU:STU-2026-0001");
        req.setStatus(AttendanceStatus.PRESENT);
        req.setMarkedMode(AttendanceMode.QR);
        req.setAllowUpdate(false);

        AttendanceRecordDto dto = attendanceService.markAttendance(req);

        assertThat(dto.getStudentUid()).isEqualTo("STU-2026-0001");
        assertThat(dto.getStatus()).isEqualTo(AttendanceStatus.PRESENT);
        assertThat(dto.getMarkedMode()).isEqualTo(AttendanceMode.QR);
    }

    @Test
    void qrScanRejectsStudentFromDifferentClass() {
        when(securityUtils.getCurrentUser()).thenReturn(teacherUser);
        when(sessionRepository.findWithDetailsById(100L)).thenReturn(Optional.of(session5A));
        when(studentRepository.findByStudentUid("STU-2026-0007")).thenReturn(Optional.of(studentIn6A));

        MarkAttendanceRequest req = new MarkAttendanceRequest();
        req.setSessionId(100L);
        req.setQrPayload("SIH25012:STU:STU-2026-0007");
        req.setStatus(AttendanceStatus.PRESENT);
        req.setAllowUpdate(false);

        assertThatThrownBy(() -> attendanceService.markAttendance(req))
                .isInstanceOf(BadRequestException.class)
                .hasMessageContaining("belongs to Class 6-A");
    }

    @Test
    void qrScanPreventsDuplicateEntry() {
        when(securityUtils.getCurrentUser()).thenReturn(teacherUser);
        when(sessionRepository.findWithDetailsById(100L)).thenReturn(Optional.of(session5A));
        when(studentRepository.findByStudentUid("STU-2026-0001")).thenReturn(Optional.of(studentIn5A));

        AttendanceRecord existing = new AttendanceRecord();
        existing.setId(50L);
        when(recordRepository.findBySessionIdAndStudentId(100L, 10L)).thenReturn(Optional.of(existing));

        MarkAttendanceRequest req = new MarkAttendanceRequest();
        req.setSessionId(100L);
        req.setQrPayload("SIH25012:STU:STU-2026-0001");
        req.setStatus(AttendanceStatus.PRESENT);
        req.setAllowUpdate(false);

        assertThatThrownBy(() -> attendanceService.markAttendance(req))
                .isInstanceOf(DuplicateResourceException.class)
                .hasMessageContaining("Attendance already marked");
    }

    @Test
    void teacherCannotCreateSessionForUnassignedClass() {
        when(securityUtils.getCurrentUser()).thenReturn(teacherUser);
        when(classRepository.findWithTeacherById(2L)).thenReturn(Optional.of(class6A));

        CreateSessionRequest req = new CreateSessionRequest();
        req.setClassId(2L);
        req.setSessionDate(LocalDate.of(2026, 12, 11));
        req.setMode(AttendanceMode.MANUAL);

        assertThatThrownBy(() -> attendanceService.createSession(req))
                .isInstanceOf(ForbiddenActionException.class);
    }

    @Test
    void offlineSyncIsIdempotentAndHandlesPartialFailure() {
        when(securityUtils.getCurrentUser()).thenReturn(teacherUser);
        when(classRepository.findWithTeacherById(1L)).thenReturn(Optional.of(class5A));
        when(teacherRepository.findByUserId(2L)).thenReturn(Optional.of(teacher));
        when(sessionRepository.findBySessionUid("OFFLINE-SES-1")).thenReturn(Optional.empty(), Optional.of(session5A));
        when(sessionRepository.save(any(AttendanceSession.class))).thenReturn(session5A);

        // Record 1: already synced (duplicate recordUid)
        AttendanceRecord alreadySynced = new AttendanceRecord();
        alreadySynced.setId(99L);
        when(recordRepository.findByRecordUid("REC-DUP-1")).thenReturn(Optional.of(alreadySynced));

        // Record 2: new valid record
        when(recordRepository.findByRecordUid("REC-NEW-2")).thenReturn(Optional.empty());
        when(studentRepository.findByStudentUid("STU-2026-0001")).thenReturn(Optional.of(studentIn5A));
        when(recordRepository.findBySessionIdAndStudentId(100L, 10L)).thenReturn(Optional.empty());
        when(recordRepository.save(any(AttendanceRecord.class))).thenAnswer(inv -> {
            AttendanceRecord r = inv.getArgument(0);
            r.setId(101L);
            return r;
        });

        // Record 3: student belongs to wrong class -> fails gracefully without aborting batch
        when(recordRepository.findByRecordUid("REC-BAD-3")).thenReturn(Optional.empty());
        when(studentRepository.findByStudentUid("STU-2026-0007")).thenReturn(Optional.of(studentIn6A));

        OfflineSyncRequest.OfflineSessionItem sesItem = new OfflineSyncRequest.OfflineSessionItem();
        sesItem.setSessionUid("OFFLINE-SES-1");
        sesItem.setClassId(1L);
        sesItem.setSessionDate(LocalDate.of(2026, 12, 11));
        sesItem.setMode(AttendanceMode.QR);

        OfflineSyncRequest.OfflineRecordItem rec1 = new OfflineSyncRequest.OfflineRecordItem();
        rec1.setRecordUid("REC-DUP-1");
        rec1.setSessionUid("OFFLINE-SES-1");
        rec1.setStudentUid("STU-2026-0001");
        rec1.setClassId(1L);
        rec1.setAttendanceDate(LocalDate.of(2026, 12, 11));
        rec1.setStatus(AttendanceStatus.PRESENT);

        OfflineSyncRequest.OfflineRecordItem rec2 = new OfflineSyncRequest.OfflineRecordItem();
        rec2.setRecordUid("REC-NEW-2");
        rec2.setSessionUid("OFFLINE-SES-1");
        rec2.setStudentUid("STU-2026-0001");
        rec2.setClassId(1L);
        rec2.setAttendanceDate(LocalDate.of(2026, 12, 11));
        rec2.setStatus(AttendanceStatus.PRESENT);
        rec2.setClientCreatedAt(Instant.now());

        OfflineSyncRequest.OfflineRecordItem rec3 = new OfflineSyncRequest.OfflineRecordItem();
        rec3.setRecordUid("REC-BAD-3");
        rec3.setSessionUid("OFFLINE-SES-1");
        rec3.setStudentUid("STU-2026-0007");
        rec3.setClassId(1L);
        rec3.setAttendanceDate(LocalDate.of(2026, 12, 11));
        rec3.setStatus(AttendanceStatus.PRESENT);

        OfflineSyncRequest syncReq = new OfflineSyncRequest();
        syncReq.setSessions(List.of(sesItem));
        syncReq.setRecords(List.of(rec1, rec2, rec3));

        OfflineSyncResponse res = attendanceService.syncOfflineAttendance(syncReq);

        assertThat(res.getSessionsSynced()).isEqualTo(1);
        assertThat(res.getRecordsSynced()).isEqualTo(1);
        assertThat(res.getRecordsDuplicateIgnored()).isEqualTo(1);
        assertThat(res.getRecordsFailed()).isEqualTo(1);
    }
}
