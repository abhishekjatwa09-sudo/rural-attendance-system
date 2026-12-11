package com.ruralattendance.repository;

import com.ruralattendance.entity.AttendanceSession;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

public interface AttendanceSessionRepository extends JpaRepository<AttendanceSession, Long> {
    @EntityGraph(attributePaths = {"schoolClass", "teacher", "teacher.user"})
    Optional<AttendanceSession> findWithDetailsById(Long id);

    @EntityGraph(attributePaths = {"schoolClass", "teacher", "teacher.user"})
    Optional<AttendanceSession> findBySessionUid(String sessionUid);

    @EntityGraph(attributePaths = {"schoolClass", "teacher", "teacher.user"})
    List<AttendanceSession> findAllByOrderBySessionDateDescIdDesc();

    @EntityGraph(attributePaths = {"schoolClass", "teacher", "teacher.user"})
    List<AttendanceSession> findBySchoolClassIdOrderBySessionDateDescIdDesc(Long classId);

    @EntityGraph(attributePaths = {"schoolClass", "teacher", "teacher.user"})
    List<AttendanceSession> findBySchoolClassIdInOrderBySessionDateDescIdDesc(List<Long> classIds);

    @EntityGraph(attributePaths = {"schoolClass", "teacher", "teacher.user"})
    List<AttendanceSession> findBySessionDateOrderByIdDesc(LocalDate sessionDate);

    Optional<AttendanceSession> findFirstBySchoolClassIdAndSessionDateOrderByIdDesc(Long classId, LocalDate sessionDate);
}
