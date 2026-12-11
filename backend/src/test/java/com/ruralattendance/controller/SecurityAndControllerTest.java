package com.ruralattendance.controller;

import com.ruralattendance.config.CorsConfig;
import com.ruralattendance.config.SecurityConfig;
import com.ruralattendance.security.CustomUserDetailsService;
import com.ruralattendance.security.JwtAuthenticationFilter;
import com.ruralattendance.security.JwtService;
import com.ruralattendance.service.StudentService;
import com.ruralattendance.service.TeacherService;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.security.test.context.support.WithMockUser;
import org.springframework.test.context.TestPropertySource;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

import java.util.List;

import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@WebMvcTest(controllers = {HealthController.class, TeacherController.class, StudentController.class})
@Import({SecurityConfig.class, CorsConfig.class, JwtAuthenticationFilter.class, JwtService.class})
@TestPropertySource(properties = {
        "app.jwt.secret=TestSecretKeyForSIH25012RuralAttendanceSystemMustBeLongEnough2026!",
        "app.jwt.expiration-ms=3600000"
})
class SecurityAndControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @MockitoBean
    private CustomUserDetailsService customUserDetailsService;

    @MockitoBean
    private TeacherService teacherService;

    @MockitoBean
    private StudentService studentService;

    @Test
    void healthEndpointIsPublic() throws Exception {
        mockMvc.perform(get("/api/health"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("UP"));
    }

    @Test
    void unauthenticatedRequestsAreRejectedWith401() throws Exception {
        mockMvc.perform(get("/api/students"))
                .andExpect(status().isUnauthorized());
    }

    @Test
    @WithMockUser(username = "ramesh.sharma", roles = {"TEACHER"})
    void teacherCannotAccessAdminTeacherEndpoint() throws Exception {
        mockMvc.perform(get("/api/teachers"))
                .andExpect(status().isForbidden());
    }

    @Test
    @WithMockUser(username = "ramesh.sharma", roles = {"TEACHER"})
    void teacherCannotCreateStudents() throws Exception {
        mockMvc.perform(post("/api/students")
                        .contentType("application/json")
                        .content("{\"rollNumber\":\"5A-99\",\"fullName\":\"Test Student\",\"classId\":1,\"gender\":\"MALE\"}"))
                .andExpect(status().isForbidden());
    }

    @Test
    @WithMockUser(username = "admin", roles = {"ADMIN"})
    void adminCanAccessTeachersEndpoint() throws Exception {
        when(teacherService.getAllTeachers()).thenReturn(List.of());
        mockMvc.perform(get("/api/teachers"))
                .andExpect(status().isOk());
    }
}
