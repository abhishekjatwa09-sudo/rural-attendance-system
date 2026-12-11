package com.ruralattendance.service;

import com.ruralattendance.dto.TeacherDto;
import com.ruralattendance.dto.TeacherRequest;
import com.ruralattendance.entity.Role;
import com.ruralattendance.entity.SchoolClass;
import com.ruralattendance.entity.Teacher;
import com.ruralattendance.entity.User;
import com.ruralattendance.exception.BadRequestException;
import com.ruralattendance.exception.DuplicateResourceException;
import com.ruralattendance.exception.ResourceNotFoundException;
import com.ruralattendance.repository.SchoolClassRepository;
import com.ruralattendance.repository.TeacherRepository;
import com.ruralattendance.repository.UserRepository;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
public class TeacherService {

    private final TeacherRepository teacherRepository;
    private final UserRepository userRepository;
    private final SchoolClassRepository classRepository;
    private final PasswordEncoder passwordEncoder;

    public TeacherService(
            TeacherRepository teacherRepository,
            UserRepository userRepository,
            SchoolClassRepository classRepository,
            PasswordEncoder passwordEncoder) {
        this.teacherRepository = teacherRepository;
        this.userRepository = userRepository;
        this.classRepository = classRepository;
        this.passwordEncoder = passwordEncoder;
    }

    @Transactional(readOnly = true)
    public List<TeacherDto> getAllTeachers() {
        return teacherRepository.findAllByOrderByIdAsc().stream()
                .map(this::toDto)
                .toList();
    }

    @Transactional(readOnly = true)
    public TeacherDto getTeacherById(Long id) {
        Teacher teacher = teacherRepository.findWithUserById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Teacher not found with ID: " + id));
        return toDto(teacher);
    }

    @Transactional
    public TeacherDto createTeacher(TeacherRequest request) {
        if (request.getPassword() == null || request.getPassword().isBlank()) {
            throw new BadRequestException("Password is required when creating a new teacher");
        }
        String username = request.getUsername().trim();
        String email = request.getEmail().trim();
        String empCode = request.getEmployeeCode().trim();

        if (userRepository.existsByUsername(username)) {
            throw new DuplicateResourceException("Username already exists: " + username);
        }
        if (userRepository.existsByEmail(email)) {
            throw new DuplicateResourceException("Email already exists: " + email);
        }
        if (teacherRepository.existsByEmployeeCode(empCode)) {
            throw new DuplicateResourceException("Employee code already exists: " + empCode);
        }

        User user = new User();
        user.setUsername(username);
        user.setEmail(email);
        user.setFullName(request.getFullName().trim());
        user.setPasswordHash(passwordEncoder.encode(request.getPassword()));
        user.setRole(Role.TEACHER);
        user.setActive(request.getActive() == null || request.getActive());
        user = userRepository.save(user);

        Teacher teacher = new Teacher();
        teacher.setUser(user);
        teacher.setEmployeeCode(empCode);
        teacher.setPhone(trimOrNull(request.getPhone()));
        teacher.setSubjectSpecialization(trimOrNull(request.getSubjectSpecialization()));
        teacher.setQualification(trimOrNull(request.getQualification()));
        teacher.setJoiningDate(request.getJoiningDate());
        teacher = teacherRepository.save(teacher);

        return toDto(teacher);
    }

    @Transactional
    public TeacherDto updateTeacher(Long id, TeacherRequest request) {
        Teacher teacher = teacherRepository.findWithUserById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Teacher not found with ID: " + id));
        User user = teacher.getUser();

        String newUsername = request.getUsername().trim();
        String newEmail = request.getEmail().trim();
        String newEmpCode = request.getEmployeeCode().trim();

        if (!newUsername.equals(user.getUsername()) && userRepository.existsByUsername(newUsername)) {
            throw new DuplicateResourceException("Username already exists: " + newUsername);
        }
        if (!newEmail.equalsIgnoreCase(user.getEmail()) && userRepository.existsByEmail(newEmail)) {
            throw new DuplicateResourceException("Email already exists: " + newEmail);
        }
        if (!newEmpCode.equals(teacher.getEmployeeCode()) && teacherRepository.existsByEmployeeCode(newEmpCode)) {
            throw new DuplicateResourceException("Employee code already exists: " + newEmpCode);
        }

        user.setUsername(newUsername);
        user.setEmail(newEmail);
        user.setFullName(request.getFullName().trim());
        if (request.getActive() != null) {
            user.setActive(request.getActive());
        }
        if (request.getPassword() != null && !request.getPassword().isBlank()) {
            user.setPasswordHash(passwordEncoder.encode(request.getPassword()));
        }
        userRepository.save(user);

        teacher.setEmployeeCode(newEmpCode);
        teacher.setPhone(trimOrNull(request.getPhone()));
        teacher.setSubjectSpecialization(trimOrNull(request.getSubjectSpecialization()));
        teacher.setQualification(trimOrNull(request.getQualification()));
        teacher.setJoiningDate(request.getJoiningDate());
        teacher = teacherRepository.save(teacher);

        return toDto(teacher);
    }

    @Transactional
    public void deleteTeacher(Long id) {
        Teacher teacher = teacherRepository.findWithUserById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Teacher not found with ID: " + id));
        List<SchoolClass> assignedClasses = classRepository.findByTeacherIdOrderByClassNameAscSectionAsc(id);
        for (SchoolClass sc : assignedClasses) {
            sc.setTeacher(null);
            classRepository.save(sc);
        }
        User user = teacher.getUser();
        teacherRepository.delete(teacher);
        userRepository.delete(user);
    }

    public TeacherDto toDto(Teacher teacher) {
        TeacherDto dto = new TeacherDto();
        dto.setId(teacher.getId());
        dto.setUserId(teacher.getUser().getId());
        dto.setUsername(teacher.getUser().getUsername());
        dto.setEmail(teacher.getUser().getEmail());
        dto.setFullName(teacher.getUser().getFullName());
        dto.setEmployeeCode(teacher.getEmployeeCode());
        dto.setPhone(teacher.getPhone());
        dto.setSubjectSpecialization(teacher.getSubjectSpecialization());
        dto.setQualification(teacher.getQualification());
        dto.setJoiningDate(teacher.getJoiningDate());
        dto.setActive(teacher.getUser().isActive());
        dto.setCreatedAt(teacher.getCreatedAt());
        return dto;
    }

    private String trimOrNull(String value) {
        return (value == null || value.isBlank()) ? null : value.trim();
    }
}
