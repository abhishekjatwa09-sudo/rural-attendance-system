package com.ruralattendance.service;

import com.ruralattendance.dto.StudentDto;
import com.ruralattendance.dto.StudentRequest;
import com.ruralattendance.entity.Role;
import com.ruralattendance.entity.SchoolClass;
import com.ruralattendance.entity.Student;
import com.ruralattendance.entity.Teacher;
import com.ruralattendance.entity.User;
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
import java.util.UUID;

@Service
public class StudentService {

    public static final String QR_PREFIX = "SIH25012:STU:";

    private final StudentRepository studentRepository;
    private final SchoolClassRepository classRepository;
    private final TeacherRepository teacherRepository;
    private final SecurityUtils securityUtils;

    public StudentService(
            StudentRepository studentRepository,
            SchoolClassRepository classRepository,
            TeacherRepository teacherRepository,
            SecurityUtils securityUtils) {
        this.studentRepository = studentRepository;
        this.classRepository = classRepository;
        this.teacherRepository = teacherRepository;
        this.securityUtils = securityUtils;
    }

    @Transactional(readOnly = true)
    public List<StudentDto> getStudents(Long classId, String search) {
        User currentUser = securityUtils.getCurrentUser();
        if (currentUser.getRole() == Role.ADMIN) {
            return studentRepository.searchStudents(classId, search).stream()
                    .map(this::toDto)
                    .toList();
        }

        Teacher teacher = teacherRepository.findByUserId(currentUser.getId())
                .orElseThrow(() -> new ResourceNotFoundException("Teacher profile not found"));
        List<Long> assignedClassIds = classRepository.findByTeacherIdOrderByClassNameAscSectionAsc(teacher.getId())
                .stream()
                .map(SchoolClass::getId)
                .toList();

        if (assignedClassIds.isEmpty()) {
            return List.of();
        }
        if (classId != null && !assignedClassIds.contains(classId)) {
            throw new ForbiddenActionException("You are not assigned to the selected class");
        }

        List<Student> students = (classId != null)
                ? studentRepository.searchStudents(classId, search)
                : studentRepository.findBySchoolClassIdInOrderBySchoolClassIdAscRollNumberAsc(assignedClassIds);

        if (classId == null && search != null && !search.isBlank()) {
            String q = search.trim().toLowerCase();
            students = students.stream()
                    .filter(s -> s.getFullName().toLowerCase().contains(q)
                            || s.getRollNumber().toLowerCase().contains(q)
                            || s.getStudentUid().toLowerCase().contains(q))
                    .toList();
        }
        return students.stream().map(this::toDto).toList();
    }

    @Transactional(readOnly = true)
    public StudentDto getStudentById(Long id) {
        Student student = studentRepository.findWithClassById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Student not found with ID: " + id));
        ensureStudentAccess(student, securityUtils.getCurrentUser());
        return toDto(student);
    }

    @Transactional
    public StudentDto createStudent(StudentRequest request) {
        SchoolClass sc = classRepository.findById(request.getClassId())
                .orElseThrow(() -> new ResourceNotFoundException("Class not found with ID: " + request.getClassId()));

        String roll = request.getRollNumber().trim();
        if (studentRepository.existsBySchoolClassIdAndRollNumber(sc.getId(), roll)) {
            throw new DuplicateResourceException("Roll number " + roll + " already exists in " + sc.getClassName() + " - " + sc.getSection());
        }

        Student student = new Student();
        student.setStudentUid(generateUniqueStudentUid());
        student.setRollNumber(roll);
        student.setFullName(request.getFullName().trim());
        student.setSchoolClass(sc);
        student.setSection((request.getSection() != null && !request.getSection().isBlank())
                ? request.getSection().trim().toUpperCase()
                : sc.getSection());
        student.setGender(request.getGender());
        student.setDateOfBirth(request.getDateOfBirth());
        student.setParentName(trimOrNull(request.getParentName()));
        student.setContactNumber(trimOrNull(request.getContactNumber()));
        student.setActive(request.getActive() == null || request.getActive());

        return toDto(studentRepository.save(student));
    }

    @Transactional
    public StudentDto updateStudent(Long id, StudentRequest request) {
        Student student = studentRepository.findWithClassById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Student not found with ID: " + id));
        SchoolClass sc = classRepository.findById(request.getClassId())
                .orElseThrow(() -> new ResourceNotFoundException("Class not found with ID: " + request.getClassId()));

        String roll = request.getRollNumber().trim();
        boolean rollOrClassChanged = !roll.equals(student.getRollNumber())
                || !sc.getId().equals(student.getSchoolClass().getId());
        if (rollOrClassChanged && studentRepository.existsBySchoolClassIdAndRollNumber(sc.getId(), roll)) {
            throw new DuplicateResourceException("Roll number " + roll + " already exists in " + sc.getClassName() + " - " + sc.getSection());
        }

        student.setRollNumber(roll);
        student.setFullName(request.getFullName().trim());
        student.setSchoolClass(sc);
        student.setSection((request.getSection() != null && !request.getSection().isBlank())
                ? request.getSection().trim().toUpperCase()
                : sc.getSection());
        student.setGender(request.getGender());
        student.setDateOfBirth(request.getDateOfBirth());
        student.setParentName(trimOrNull(request.getParentName()));
        student.setContactNumber(trimOrNull(request.getContactNumber()));
        if (request.getActive() != null) {
            student.setActive(request.getActive());
        }

        return toDto(studentRepository.save(student));
    }

    @Transactional
    public void deleteStudent(Long id) {
        Student student = studentRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Student not found with ID: " + id));
        studentRepository.delete(student);
    }

    public void ensureStudentAccess(Student student, User user) {
        if (user.getRole() == Role.ADMIN) {
            return;
        }
        Teacher teacher = student.getSchoolClass().getTeacher();
        if (teacher == null || !teacher.getUser().getId().equals(user.getId())) {
            throw new ForbiddenActionException("You are not authorized to access students outside your assigned classes");
        }
    }

    public StudentDto toDto(Student s) {
        StudentDto dto = new StudentDto();
        dto.setId(s.getId());
        dto.setStudentUid(s.getStudentUid());
        dto.setQrPayload(QR_PREFIX + s.getStudentUid());
        dto.setRollNumber(s.getRollNumber());
        dto.setFullName(s.getFullName());
        dto.setClassId(s.getSchoolClass().getId());
        dto.setClassName(s.getSchoolClass().getClassName());
        dto.setSection(s.getSection());
        dto.setGender(s.getGender());
        dto.setDateOfBirth(s.getDateOfBirth());
        dto.setParentName(s.getParentName());
        dto.setContactNumber(s.getContactNumber());
        dto.setActive(s.isActive());
        dto.setCreatedAt(s.getCreatedAt());
        return dto;
    }

    private String generateUniqueStudentUid() {
        String candidate;
        do {
            candidate = "STU-2026-" + UUID.randomUUID().toString().substring(0, 8).toUpperCase();
        } while (studentRepository.existsByStudentUid(candidate));
        return candidate;
    }

    private String trimOrNull(String value) {
        return (value == null || value.isBlank()) ? null : value.trim();
    }
}
