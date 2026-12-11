package com.ruralattendance.service;

import com.ruralattendance.dto.AuthResponse;
import com.ruralattendance.dto.ChangePasswordRequest;
import com.ruralattendance.dto.LoginRequest;
import com.ruralattendance.dto.UserProfileDto;
import com.ruralattendance.entity.Teacher;
import com.ruralattendance.entity.User;
import com.ruralattendance.exception.BadRequestException;
import com.ruralattendance.repository.TeacherRepository;
import com.ruralattendance.repository.UserRepository;
import com.ruralattendance.security.JwtService;
import com.ruralattendance.security.SecurityUtils;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.HashMap;
import java.util.Map;

@Service
public class AuthService {

    private final AuthenticationManager authenticationManager;
    private final UserDetailsService userDetailsService;
    private final JwtService jwtService;
    private final UserRepository userRepository;
    private final TeacherRepository teacherRepository;
    private final PasswordEncoder passwordEncoder;
    private final SecurityUtils securityUtils;

    public AuthService(
            AuthenticationManager authenticationManager,
            UserDetailsService userDetailsService,
            JwtService jwtService,
            UserRepository userRepository,
            TeacherRepository teacherRepository,
            PasswordEncoder passwordEncoder,
            SecurityUtils securityUtils) {
        this.authenticationManager = authenticationManager;
        this.userDetailsService = userDetailsService;
        this.jwtService = jwtService;
        this.userRepository = userRepository;
        this.teacherRepository = teacherRepository;
        this.passwordEncoder = passwordEncoder;
        this.securityUtils = securityUtils;
    }

    public AuthResponse login(LoginRequest request) {
        authenticationManager.authenticate(
                new UsernamePasswordAuthenticationToken(request.getUsername().trim(), request.getPassword())
        );

        User user = userRepository.findByUsername(request.getUsername().trim())
                .orElseThrow(() -> new BadRequestException("User not found"));
        UserDetails userDetails = userDetailsService.loadUserByUsername(user.getUsername());

        Map<String, Object> claims = new HashMap<>();
        claims.put("role", user.getRole().name());
        claims.put("userId", user.getId());

        String token = jwtService.generateToken(userDetails, claims);
        return new AuthResponse(token, jwtService.getExpirationMs(), toProfileDto(user));
    }

    @Transactional(readOnly = true)
    public UserProfileDto getCurrentProfile() {
        return toProfileDto(securityUtils.getCurrentUser());
    }

    @Transactional
    public UserProfileDto updateProfile(String fullName, String email, String phone) {
        User user = securityUtils.getCurrentUser();
        if (fullName != null && !fullName.isBlank()) {
            user.setFullName(fullName.trim());
        }
        if (email != null && !email.isBlank() && !email.trim().equalsIgnoreCase(user.getEmail())) {
            if (userRepository.existsByEmail(email.trim())) {
                throw new BadRequestException("Email is already in use");
            }
            user.setEmail(email.trim());
        }
        userRepository.save(user);

        if (phone != null) {
            teacherRepository.findByUserId(user.getId()).ifPresent(teacher -> {
                teacher.setPhone(phone.trim());
                teacherRepository.save(teacher);
            });
        }
        return toProfileDto(user);
    }

    @Transactional
    public void changePassword(ChangePasswordRequest request) {
        User user = securityUtils.getCurrentUser();
        if (!passwordEncoder.matches(request.getCurrentPassword(), user.getPasswordHash())) {
            throw new BadRequestException("Current password is incorrect");
        }
        user.setPasswordHash(passwordEncoder.encode(request.getNewPassword()));
        userRepository.save(user);
    }

    public UserProfileDto toProfileDto(User user) {
        UserProfileDto dto = new UserProfileDto();
        dto.setId(user.getId());
        dto.setUsername(user.getUsername());
        dto.setEmail(user.getEmail());
        dto.setFullName(user.getFullName());
        dto.setRole(user.getRole());
        dto.setActive(user.isActive());

        Teacher teacher = teacherRepository.findByUserId(user.getId()).orElse(null);
        if (teacher != null) {
            dto.setTeacherId(teacher.getId());
            dto.setEmployeeCode(teacher.getEmployeeCode());
            dto.setPhone(teacher.getPhone());
            dto.setSubjectSpecialization(teacher.getSubjectSpecialization());
            dto.setQualification(teacher.getQualification());
        }
        return dto;
    }
}
