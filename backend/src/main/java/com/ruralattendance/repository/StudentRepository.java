package com.ruralattendance.repository;

import com.ruralattendance.entity.Student;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface StudentRepository extends JpaRepository<Student, Long> {
    @EntityGraph(attributePaths = {"schoolClass"})
    List<Student> findAllByOrderBySchoolClassIdAscRollNumberAsc();

    @EntityGraph(attributePaths = {"schoolClass"})
    List<Student> findBySchoolClassIdOrderByRollNumberAsc(Long classId);

    @EntityGraph(attributePaths = {"schoolClass"})
    List<Student> findBySchoolClassIdInOrderBySchoolClassIdAscRollNumberAsc(List<Long> classIds);

    @EntityGraph(attributePaths = {"schoolClass"})
    Optional<Student> findWithClassById(Long id);

    @EntityGraph(attributePaths = {"schoolClass"})
    Optional<Student> findByStudentUid(String studentUid);

    boolean existsByStudentUid(String studentUid);
    boolean existsBySchoolClassIdAndRollNumber(Long classId, String rollNumber);
    long countBySchoolClassId(Long classId);
    long countByActiveTrue();

    @EntityGraph(attributePaths = {"schoolClass"})
    @Query("SELECT s FROM Student s WHERE " +
           "(:classId IS NULL OR s.schoolClass.id = :classId) AND " +
           "(:search IS NULL OR :search = '' OR " +
           "LOWER(s.fullName) LIKE LOWER(CONCAT('%', :search, '%')) OR " +
           "LOWER(s.rollNumber) LIKE LOWER(CONCAT('%', :search, '%')) OR " +
           "LOWER(s.studentUid) LIKE LOWER(CONCAT('%', :search, '%'))) " +
           "ORDER BY s.schoolClass.id ASC, s.rollNumber ASC")
    List<Student> searchStudents(@Param("classId") Long classId, @Param("search") String search);
}
