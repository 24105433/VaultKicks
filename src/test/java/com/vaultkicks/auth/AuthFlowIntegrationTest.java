package com.vaultkicks.auth;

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
@DisplayName("Auth flow: login, /me, logout")
class AuthFlowIntegrationTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private PasswordEncoder passwordEncoder;

    @MockBean
    private UserRepository userRepository;

    private User existingUser() {
        User u = User.builder()
            .email("user@vk.com")
            .passwordHash(passwordEncoder.encode("MyP@ssw0rd!"))
            .role(UserRole.CUSTOMER)
            .firstName("Joe")
            .lastName("User")
            .active(true)
            .build();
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
    }

    @Test
    @DisplayName("TC-AUTH-4.1: valid login returns 200 + JSESSIONID cookie")
    void validLoginReturnsSessionCookie() throws Exception {
        User user = existingUser();
        when(userRepository.findByEmail("user@vk.com")).thenReturn(Optional.of(user));

        mockMvc.perform(post("/api/auth/login")
                .contentType(MediaType.APPLICATION_FORM_URLENCODED)
                .param("email", "user@vk.com")
                .param("password", "MyP@ssw0rd!"))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.email").value("user@vk.com"))
            .andExpect(result -> {
                Cookie session = result.getResponse().getCookie("JSESSIONID");
                if (session == null) {
                    throw new AssertionError("JSESSIONID cookie not set");
                }
                if (!session.isHttpOnly()) {
                    throw new AssertionError("JSESSIONID must be HttpOnly");
                }
            });
    }

    @Test
    @DisplayName("TC-AUTH-4.2: wrong password returns 401 + INVALID_CREDENTIALS")
    void wrongPasswordReturns401() throws Exception {
        User user = existingUser();
        when(userRepository.findByEmail("user@vk.com")).thenReturn(Optional.of(user));

        mockMvc.perform(post("/api/auth/login")
                .contentType(MediaType.APPLICATION_FORM_URLENCODED)
                .param("email", "user@vk.com")
                .param("password", "wrong-password"))
            .andExpect(status().isUnauthorized())
            .andExpect(jsonPath("$.errorCode").value("INVALID_CREDENTIALS"));
    }

    @Test
    @DisplayName("TC-AUTH-4.3: unknown email returns 401 (NOT 404 - user enumeration protection)")
    void unknownEmailReturns401() throws Exception {
        when(userRepository.findByEmail("ghost@vk.com")).thenReturn(Optional.empty());

        mockMvc.perform(post("/api/auth/login")
                .contentType(MediaType.APPLICATION_FORM_URLENCODED)
                .param("email", "ghost@vk.com")
                .param("password", "any-password"))
            .andExpect(status().isUnauthorized())
            .andExpect(jsonPath("$.errorCode").value("INVALID_CREDENTIALS"));
    }

    @Test
    @DisplayName("TC-AUTH-4.4: deactivated account cannot login (returns 401)")
    void deactivatedAccountCannotLogin() throws Exception {
        User user = existingUser();
        try {
            var activeField = User.class.getDeclaredField("active");
            activeField.setAccessible(true);
            activeField.set(user, false);
        } catch (Exception e) {
            throw new RuntimeException(e);
        }
        when(userRepository.findByEmail("user@vk.com")).thenReturn(Optional.of(user));

        mockMvc.perform(post("/api/auth/login")
                .contentType(MediaType.APPLICATION_FORM_URLENCODED)
                .param("email", "user@vk.com")
                .param("password", "MyP@ssw0rd!"))
            .andExpect(status().isUnauthorized());
    }

    @Test
    @DisplayName("TC-AUTH-4.5: /api/auth/me with valid session returns user data")
    void meWithValidSessionReturnsUser() throws Exception {
        User user = existingUser();
        when(userRepository.findByEmail("user@vk.com")).thenReturn(Optional.of(user));

        MvcResult loginResult = mockMvc.perform(post("/api/auth/login")
                .contentType(MediaType.APPLICATION_FORM_URLENCODED)
                .param("email", "user@vk.com")
                .param("password", "MyP@ssw0rd!"))
            .andExpect(status().isOk())
            .andReturn();

        Cookie session = loginResult.getResponse().getCookie("JSESSIONID");

        mockMvc.perform(get("/api/auth/me").cookie(session))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.email").value("user@vk.com"))
            .andExpect(jsonPath("$.role").value("CUSTOMER"));
    }

    @Test
    @DisplayName("TC-AUTH-4.6: /api/auth/me without session returns 401")
    void meWithoutSessionReturns401() throws Exception {
        mockMvc.perform(get("/api/auth/me"))
            .andExpect(status().isUnauthorized());
    }

    @Test
    @DisplayName("TC-AUTH-4.7: logout invalidates session - old cookie rejected on /me")
    void logoutInvalidatesSession() throws Exception {
        User user = existingUser();
        when(userRepository.findByEmail("user@vk.com")).thenReturn(Optional.of(user));

        MvcResult loginResult = mockMvc.perform(post("/api/auth/login")
                .contentType(MediaType.APPLICATION_FORM_URLENCODED)
                .param("email", "user@vk.com")
                .param("password", "MyP@ssw0rd!"))
            .andReturn();
        Cookie session = loginResult.getResponse().getCookie("JSESSIONID");

        mockMvc.perform(get("/api/auth/me").cookie(session))
            .andExpect(status().isOk());

        mockMvc.perform(post("/api/auth/logout").cookie(session))
            .andExpect(status().isNoContent());

        mockMvc.perform(get("/api/auth/me").cookie(session))
            .andExpect(status().isUnauthorized());
    }
}
