package com.ruralattendance.repository;

import com.ruralattendance.entity.SchoolClass;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface SchoolClassRepository extends JpaRepository<SchoolClass, Long> {
    @EntityGraph(attributePaths = {"teacher", "teacher.user"})
    List<SchoolClass> findAllByOrderByClassNameAscSectionAsc();

    @EntityGraph(attributePaths = {"teacher", "teacher.user"})
    List<SchoolClass> findByTeacherIdOrderByClassNameAscSectionAsc(Long teacherId);

    @EntityGraph(attributePaths = {"teacher", "teacher.user"})
    Optional<SchoolClass> findWithTeacherById(Long id);

    boolean existsByClassNameAndSectionAndAcademicYear(String className, String section, String academicYear);
}
