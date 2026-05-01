package com.vaultkicks.admin.controller;

import com.vaultkicks.auth.entity.User;
import com.vaultkicks.auth.repository.UserRepository;
import com.vaultkicks.common.enums.UserRole;
import jakarta.servlet.http.Cookie;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.mock.mockito.MockBean;
import org.springframework.http.MediaType;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

import java.lang.reflect.Field;
import java.time.LocalDateTime;
import java.util.Optional;
import java.util.UUID;

import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
@DisplayName("RBAC: /api/admin/ping access control")
class AdminPingControllerIntegrationTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private PasswordEncoder passwordEncoder;

    @MockBean
    private UserRepository userRepository;

    private User userWithRole(String email, UserRole role) {
        User u = User.builder()
            .email(email)
            .passwordHash(passwordEncoder.encode("MyP@ssw0rd!"))
            .role(role)
            .firstName("Test")
            .lastName("User")
            .active(true)
            .build();
        try {
            Field idField = User.class.getSuperclass().getDeclaredField("id");
            idField.setAccessible(true);
            idField.set(u, UUID.randomUUID());
            Field createdAtField = User.class.getSuperclass().getDeclaredField("createdAt");
            createdAtField.setAccessible(true);
            createdAtField.set(u, LocalDateTime.now());
        } catch (Exception e) {
            throw new RuntimeException(e);
        }
        return u;
    }

    private Cookie loginAs(String email, UserRole role) throws Exception {
        when(userRepository.findByEmail(email)).thenReturn(Optional.of(userWithRole(email, role)));
        MvcResult result = mockMvc.perform(post("/api/auth/login")
                .contentType(MediaType.APPLICATION_FORM_URLENCODED)
                .param("email", email)
                .param("password", "MyP@ssw0rd!"))
            .andExpect(status().isOk())
            .andReturn();
        return result.getResponse().getCookie("JSESSIONID");
    }

    @Test
    @DisplayName("TC-AUTH-5.1: unauthenticated request to /api/admin/ping returns 401")
    void unauthenticatedReturns401() throws Exception {
        mockMvc.perform(get("/api/admin/ping"))
            .andExpect(status().isUnauthorized());
    }

    @Test
    @DisplayName("TC-AUTH-5.2: customer accessing /api/admin/ping returns 403")
    void customerReturns403() throws Exception {
        Cookie session = loginAs("customer@vk.com", UserRole.CUSTOMER);

        mockMvc.perform(get("/api/admin/ping").cookie(session))
            .andExpect(status().isForbidden());
    }

    @Test
    @DisplayName("TC-AUTH-5.3: admin accessing /api/admin/ping returns 200")
    void adminReturns200() throws Exception {
        Cookie session = loginAs("admin@vk.com", UserRole.ADMIN);

        mockMvc.perform(get("/api/admin/ping").cookie(session))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.message").value("Admin access confirmed"))
            .andExpect(jsonPath("$.principal").value("admin@vk.com"));
    }

    @Test
    @DisplayName("TC-AUTH-5.4: ROLE_ prefix correctly applied (admin authority maps to hasRole('ADMIN'))")
    void roleAuthorityFormatCorrect() throws Exception {
        Cookie session = loginAs("admin@vk.com", UserRole.ADMIN);

        mockMvc.perform(get("/api/admin/ping").cookie(session))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.authorities[0].authority").value("ROLE_ADMIN"));
    }
}
