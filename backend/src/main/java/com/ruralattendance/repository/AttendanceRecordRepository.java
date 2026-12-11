package com.ruralattendance.repository;

import com.ruralattendance.entity.AttendanceRecord;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

public interface AttendanceRecordRepository extends JpaRepository<AttendanceRecord, Long> {
    Optional<AttendanceRecord> findByRecordUid(String recordUid);
    Optional<AttendanceRecord> findBySessionIdAndStudentId(Long sessionId, Long studentId);

    @EntityGraph(attributePaths = {"student", "schoolClass", "session", "markedBy"})
    List<AttendanceRecord> findBySessionIdOrderByStudentRollNumberAsc(Long sessionId);

    @EntityGraph(attributePaths = {"student", "schoolClass", "session", "markedBy"})
    List<AttendanceRecord> findByAttendanceDateOrderBySchoolClassIdAscStudentRollNumberAsc(LocalDate date);

    @EntityGraph(attributePaths = {"student", "schoolClass", "session", "markedBy"})
    List<AttendanceRecord> findByAttendanceDateAndSchoolClassIdOrderByStudentRollNumberAsc(LocalDate date, Long classId);

    @EntityGraph(attributePaths = {"student", "schoolClass", "session", "markedBy"})
    List<AttendanceRecord> findByAttendanceDateAndSchoolClassIdInOrderBySchoolClassIdAscStudentRollNumberAsc(LocalDate date, List<Long> classIds);

    @EntityGraph(attributePaths = {"student", "schoolClass", "session", "markedBy"})
    List<AttendanceRecord> findByStudentIdOrderByAttendanceDateDesc(Long studentId);

    @EntityGraph(attributePaths = {"student", "schoolClass", "session", "markedBy"})
    List<AttendanceRecord> findByAttendanceDateBetweenOrderByAttendanceDateAsc(LocalDate start, LocalDate end);

    @EntityGraph(attributePaths = {"student", "schoolClass", "session", "markedBy"})
    List<AttendanceRecord> findByAttendanceDateBetweenAndSchoolClassIdOrderByAttendanceDateAsc(LocalDate start, LocalDate end, Long classId);

    @EntityGraph(attributePaths = {"student", "schoolClass", "session", "markedBy"})
    List<AttendanceRecord> findByAttendanceDateBetweenAndSchoolClassIdInOrderByAttendanceDateAsc(LocalDate start, LocalDate end, List<Long> classIds);

    long countBySessionId(Long sessionId);
}
