package com.vaultkicks.support.controller;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.vaultkicks.auth.entity.User;
import com.vaultkicks.auth.repository.UserRepository;
import com.vaultkicks.common.enums.UserRole;
import jakarta.servlet.http.Cookie;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.mock.mockito.MockBean;
import org.springframework.http.MediaType;
import org.springframework.mail.MailSendException;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

import java.lang.reflect.Field;
import java.time.LocalDateTime;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.verify;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
@DisplayName("SupportController integration")
class SupportControllerIntegrationTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private PasswordEncoder passwordEncoder;

    @MockBean
    private JavaMailSender javaMailSender;

    private Cookie loginAs(String email) throws Exception {
        User customer = User.builder()
                .email(email)
                .passwordHash(passwordEncoder.encode("MyP@ssw0rd!"))
                .role(UserRole.CUSTOMER)
                .firstName("Support")
                .lastName("Tester")
                .phoneNumber("+639171234567")
                .active(true)
                .build();
        try {
            Field idField = User.class.getSuperclass().getDeclaredField("id");
            idField.setAccessible(true);
            idField.set(customer, UUID.randomUUID());
            Field createdAtField = User.class.getSuperclass().getDeclaredField("createdAt");
            createdAtField.setAccessible(true);
            createdAtField.set(customer, LocalDateTime.now());
        } catch (Exception e) {
            throw new RuntimeException(e);
        }
        userRepository.save(customer);

        MvcResult result = mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_FORM_URLENCODED)
                        .param("email", email)
                        .param("password", "MyP@ssw0rd!"))
                .andExpect(status().isOk())
                .andReturn();
        return result.getResponse().getCookie("JSESSIONID");
    }

    private String validBody() {
        return """
                {
                  "subject": "Missing item from order",
                  "category": "ORDER_ISSUE",
                  "description": "My order arrived without the box."
                }
                """;
    }

    @Test
    @DisplayName("submitProblemReport_authenticated_sendsEmailAndReturns204")
    void submitProblemReport_authenticated_sendsEmailAndReturns204() throws Exception {
        Cookie session = loginAs("support-report@vk.com");

        mockMvc.perform(post("/api/support/problem-report")
                        .cookie(session)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(validBody()))
                .andExpect(status().isNoContent());

        ArgumentCaptor<SimpleMailMessage> captor = ArgumentCaptor.forClass(SimpleMailMessage.class);
        verify(javaMailSender).send(captor.capture());
        SimpleMailMessage sent = captor.getValue();
        assertThat(sent.getTo()).containsExactly("vaultkicks.support@gmail.com");
        assertThat(sent.getSubject()).contains("[VaultKicks Support]");
        assertThat(sent.getSubject()).contains("ORDER_ISSUE");
        assertThat(sent.getSubject()).contains("Missing item from order");
        assertThat(sent.getText()).contains("Support Tester");
        assertThat(sent.getText()).contains("support-report@vk.com");
        assertThat(sent.getText()).contains("My order arrived without the box.");
    }

    @Test
    @DisplayName("submitProblemReport_unauthenticated_returns401")
    void submitProblemReport_unauthenticated_returns401() throws Exception {
        mockMvc.perform(post("/api/support/problem-report")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(validBody()))
                .andExpect(status().isUnauthorized());
    }

    @Test
    @DisplayName("submitProblemReport_emptySubject_returns400")
    void submitProblemReport_emptySubject_returns400() throws Exception {
        Cookie session = loginAs("support-empty-subject@vk.com");
        String body = """
                {
                  "subject": "   ",
                  "category": "ORDER_ISSUE",
                  "description": "Details here."
                }
                """;

        mockMvc.perform(post("/api/support/problem-report")
                        .cookie(session)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(body))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errorCode").value("VALIDATION_FAILED"));
    }

    @Test
    @DisplayName("submitProblemReport_invalidCategory_returns400")
    void submitProblemReport_invalidCategory_returns400() throws Exception {
        Cookie session = loginAs("support-invalid-cat@vk.com");
        String body = """
                {
                  "subject": "Help",
                  "category": "NOT_A_CATEGORY",
                  "description": "Details here."
                }
                """;

        mockMvc.perform(post("/api/support/problem-report")
                        .cookie(session)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(body))
                .andExpect(status().isBadRequest());
    }

    @Test
    @DisplayName("submitProblemReport_mailSendThrows_returns502")
    void submitProblemReport_mailSendThrows_returns502() throws Exception {
        Cookie session = loginAs("support-mail-fail@vk.com");
        doThrow(new MailSendException("SMTP down")).when(javaMailSender).send(any(SimpleMailMessage.class));

        mockMvc.perform(post("/api/support/problem-report")
                        .cookie(session)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(validBody()))
                .andExpect(status().isBadGateway())
                .andExpect(jsonPath("$.errorCode").value("EMAIL_SEND_FAILED"))
                .andExpect(jsonPath("$.message").value("Could not send your report. Please try again."));
    }
}
