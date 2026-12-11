package com.ruralattendance.repository;

import com.ruralattendance.entity.Teacher;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface TeacherRepository extends JpaRepository<Teacher, Long> {
    @EntityGraph(attributePaths = {"user"})
    List<Teacher> findAllByOrderByIdAsc();

    @EntityGraph(attributePaths = {"user"})
    Optional<Teacher> findWithUserById(Long id);

    @EntityGraph(attributePaths = {"user"})
    Optional<Teacher> findByUserId(Long userId);

    boolean existsByEmployeeCode(String employeeCode);
}
