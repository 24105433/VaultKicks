package com.vaultkicks.auth.controller;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.vaultkicks.auth.dto.RegisterRequest;
import com.vaultkicks.auth.entity.User;
import com.vaultkicks.auth.repository.UserRepository;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.mock.mockito.MockBean;
import org.springframework.http.MediaType;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;

import java.time.LocalDateTime;
import java.util.UUID;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
@DisplayName("POST /api/auth/register")
class AuthControllerIntegrationTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @MockBean
    private UserRepository userRepository;

    @Test
    @DisplayName("TC-AUTH-3.1: valid request returns 201 with user data")
    void validRequestReturns201() throws Exception {
        when(userRepository.existsByEmail("user@vk.com")).thenReturn(false);
        when(userRepository.save(any(User.class))).thenAnswer(inv -> {
            User u = inv.getArgument(0);
            // Simulate @PrePersist + @CreationTimestamp
            try {
                var idField = User.class.getSuperclass().getDeclaredField("id");
                idField.setAccessible(true);
                idField.set(u, UUID.randomUUID());
                var createdAtField = User.class.getSuperclass().getDeclaredField("createdAt");
                createdAtField.setAccessible(true);
                createdAtField.set(u, LocalDateTime.now());
            } catch (Exception e) {
                throw new RuntimeException(e);
            }
            return u;
        });

        RegisterRequest request = new RegisterRequest(
                "user@vk.com", "MyP@ssw0rd!", "Joe", "User", "+639171234567"
        );

        mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.id").exists())
                .andExpect(jsonPath("$.email").value("user@vk.com"))
                .andExpect(jsonPath("$.firstName").value("Joe"))
                .andExpect(jsonPath("$.lastName").value("User"))
                .andExpect(jsonPath("$.role").value("CUSTOMER"))
                .andExpect(jsonPath("$.active").value(true));
    }

    @Test
    @DisplayName("TC-AUTH-3.2: duplicate email returns 409 with EMAIL_ALREADY_EXISTS")
    void duplicateEmailReturns409() throws Exception {
        when(userRepository.existsByEmail("dup@vk.com")).thenReturn(true);

        RegisterRequest request = new RegisterRequest(
                "dup@vk.com", "MyP@ssw0rd!", "Dup", "User", null
        );

        mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.errorCode").value("EMAIL_ALREADY_EXISTS"))
                .andExpect(jsonPath("$.status").value(409))
                .andExpect(jsonPath("$.path").value("/api/auth/register"))
                .andExpect(jsonPath("$.timestamp").exists());
    }

    @Test
    @DisplayName("TC-AUTH-3.3: invalid email format returns 400 with field errors")
    void invalidEmailFormatReturns400() throws Exception {
        RegisterRequest request = new RegisterRequest(
                "not-an-email", "MyP@ssw0rd!", "Joe", "User", null
        );

        mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errorCode").value("VALIDATION_FAILED"))
                .andExpect(jsonPath("$.fieldErrors[?(@.field=='email')]").exists());
    }

    @Test
    @DisplayName("TC-AUTH-3.4: missing required fields returns 400")
    void missingRequiredFieldsReturns400() throws Exception {
        String body = """
                {
                    "email": "",
                    "password": "",
                    "firstName": "",
                    "lastName": ""
                }
                """;

        mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(body))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errorCode").value("VALIDATION_FAILED"))
                .andExpect(jsonPath("$.fieldErrors").isArray());
    }

    @Test
    @DisplayName("TC-AUTH-3.6: response NEVER includes passwordHash")
    void responseDoesNotLeakPasswordHash() throws Exception {
        when(userRepository.existsByEmail(anyString())).thenReturn(false);
        when(userRepository.save(any(User.class))).thenAnswer(inv -> {
            User u = inv.getArgument(0);
            try {
                var idField = User.class.getSuperclass().getDeclaredField("id");
                idField.setAccessible(true);
                idField.set(u, UUID.randomUUID());
                var createdAtField = User.class.getSuperclass().getDeclaredField("createdAt");
                createdAtField.setAccessible(true);
                createdAtField.set(u, LocalDateTime.now());
            } catch (Exception e) {
                throw new RuntimeException(e);
            }
            return u;
        });

        RegisterRequest request = new RegisterRequest(
                "leak@vk.com", "MyP@ssw0rd!", "Leak", "Test", null
        );

        mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.passwordHash").doesNotExist())
                .andExpect(jsonPath("$.password").doesNotExist());
    }
}
