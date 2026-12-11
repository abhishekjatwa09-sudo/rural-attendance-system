package com.ruralattendance.service;

import com.ruralattendance.dto.ClassDto;
import com.ruralattendance.dto.ClassRequest;
import com.ruralattendance.entity.Role;
import com.ruralattendance.entity.SchoolClass;
import com.ruralattendance.entity.Teacher;
import com.ruralattendance.entity.User;
import com.ruralattendance.exception.BadRequestException;
import com.ruralattendance.exception.DuplicateResourceException;
import com.ruralattendance.exception.ForbiddenActionException;
import com.ruralattendance.exception.ResourceNotFoundException;
import com.ruralattendance.repository.SchoolClassRepository;
import com.ruralattendance.repository.StudentRepository;
import com.ruralattendance.repository.TeacherRepository;
import com.ruralattendance.security.SecurityUtils;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
public class ClassService {

    private final SchoolClassRepository classRepository;
    private final TeacherRepository teacherRepository;
    private final StudentRepository studentRepository;
    private final SecurityUtils securityUtils;

    public ClassService(
            SchoolClassRepository classRepository,
            TeacherRepository teacherRepository,
            StudentRepository studentRepository,
            SecurityUtils securityUtils) {
        this.classRepository = classRepository;
        this.teacherRepository = teacherRepository;
        this.studentRepository = studentRepository;
        this.securityUtils = securityUtils;
    }

    @Transactional(readOnly = true)
    public List<ClassDto> getClassesForCurrentUser() {
        User currentUser = securityUtils.getCurrentUser();
        List<SchoolClass> classes;
        if (currentUser.getRole() == Role.ADMIN) {
            classes = classRepository.findAllByOrderByClassNameAscSectionAsc();
        } else {
            Teacher teacher = teacherRepository.findByUserId(currentUser.getId())
                    .orElseThrow(() -> new ResourceNotFoundException("Teacher profile not found"));
            classes = classRepository.findByTeacherIdOrderByClassNameAscSectionAsc(teacher.getId());
        }
        return classes.stream().map(this::toDto).toList();
    }

    @Transactional(readOnly = true)
    public ClassDto getClassById(Long id) {
        SchoolClass sc = classRepository.findWithTeacherById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Class not found with ID: " + id));
        ensureClassReadAccess(sc, securityUtils.getCurrentUser());
        return toDto(sc);
    }

    @Transactional
    public ClassDto createClass(ClassRequest request) {
        String className = request.getClassName().trim();
        String section = request.getSection().trim().toUpperCase();
        String academicYear = request.getAcademicYear().trim();

        if (classRepository.existsByClassNameAndSectionAndAcademicYear(className, section, academicYear)) {
            throw new DuplicateResourceException("Class already exists: " + className + " - " + section + " (" + academicYear + ")");
        }

        SchoolClass sc = new SchoolClass();
        sc.setClassName(className);
        sc.setSection(section);
        sc.setAcademicYear(academicYear);
        sc.setRoomNumber(request.getRoomNumber() != null ? request.getRoomNumber().trim() : null);

        if (request.getTeacherId() != null) {
            Teacher teacher = teacherRepository.findWithUserById(request.getTeacherId())
                    .orElseThrow(() -> new ResourceNotFoundException("Teacher not found with ID: " + request.getTeacherId()));
            sc.setTeacher(teacher);
        }

        return toDto(classRepository.save(sc));
    }

    @Transactional
    public ClassDto updateClass(Long id, ClassRequest request) {
        SchoolClass sc = classRepository.findWithTeacherById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Class not found with ID: " + id));

        String className = request.getClassName().trim();
        String section = request.getSection().trim().toUpperCase();
        String academicYear = request.getAcademicYear().trim();

        boolean identityChanged = !className.equals(sc.getClassName())
                || !section.equals(sc.getSection())
                || !academicYear.equals(sc.getAcademicYear());
        if (identityChanged && classRepository.existsByClassNameAndSectionAndAcademicYear(className, section, academicYear)) {
            throw new DuplicateResourceException("Another class already exists with name/section/year: " + className + " - " + section);
        }

        sc.setClassName(className);
        sc.setSection(section);
        sc.setAcademicYear(academicYear);
        sc.setRoomNumber(request.getRoomNumber() != null ? request.getRoomNumber().trim() : null);

        if (request.getTeacherId() != null) {
            Teacher teacher = teacherRepository.findWithUserById(request.getTeacherId())
                    .orElseThrow(() -> new ResourceNotFoundException("Teacher not found with ID: " + request.getTeacherId()));
            sc.setTeacher(teacher);
        } else {
            sc.setTeacher(null);
        }

        return toDto(classRepository.save(sc));
    }

    @Transactional
    public void deleteClass(Long id) {
        SchoolClass sc = classRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Class not found with ID: " + id));
        long count = studentRepository.countBySchoolClassId(id);
        if (count > 0) {
            throw new BadRequestException("Cannot delete class with " + count + " enrolled students. Reassign or remove students first.");
        }
        classRepository.delete(sc);
    }

    public void ensureClassReadAccess(SchoolClass sc, User user) {
        if (user.getRole() == Role.ADMIN) {
            return;
        }
        if (sc.getTeacher() == null || !sc.getTeacher().getUser().getId().equals(user.getId())) {
            throw new ForbiddenActionException("You are not assigned to class " + sc.getClassName() + " - " + sc.getSection());
        }
    }

    public ClassDto toDto(SchoolClass sc) {
        ClassDto dto = new ClassDto();
        dto.setId(sc.getId());
        dto.setClassName(sc.getClassName());
        dto.setSection(sc.getSection());
        dto.setAcademicYear(sc.getAcademicYear());
        dto.setRoomNumber(sc.getRoomNumber());
        if (sc.getTeacher() != null) {
            dto.setTeacherId(sc.getTeacher().getId());
            dto.setTeacherName(sc.getTeacher().getUser().getFullName());
            dto.setTeacherEmployeeCode(sc.getTeacher().getEmployeeCode());
        }
        dto.setStudentCount(studentRepository.countBySchoolClassId(sc.getId()));
        dto.setCreatedAt(sc.getCreatedAt());
        return dto;
    }
}
