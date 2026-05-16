package com.vaultkicks.auth.controller;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.vaultkicks.auth.dto.ChangePasswordRequest;
import com.vaultkicks.auth.dto.RegisterRequest;
import com.vaultkicks.auth.dto.UpdateProfileRequest;
import com.vaultkicks.auth.entity.User;
import com.vaultkicks.auth.repository.UserRepository;
import com.vaultkicks.notification.repository.NotificationLogRepository;
import com.vaultkicks.testsupport.SyncAsyncTestConfig;
import com.vaultkicks.common.enums.UserRole;
import jakarta.servlet.http.Cookie;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
@Transactional
@Import(SyncAsyncTestConfig.class)
@DisplayName("AuthController integration")
class AuthControllerIntegrationTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private NotificationLogRepository notificationLogRepository;

    @Autowired
    private PasswordEncoder passwordEncoder;

    private Cookie login(String email, String rawPassword) throws Exception {
        MvcResult result = mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_FORM_URLENCODED)
                        .param("email", email)
                        .param("password", rawPassword))
                .andExpect(status().isOk())
                .andReturn();
        return result.getResponse().getCookie("JSESSIONID");
    }

    private User persistCustomer(String email, String rawPassword, String firstName, String lastName, String phone) {
        User customer = User.builder()
                .email(email)
                .passwordHash(passwordEncoder.encode(rawPassword))
                .role(UserRole.CUSTOMER)
                .firstName(firstName)
                .lastName(lastName)
                .phoneNumber(phone)
                .active(true)
                .build();
        return userRepository.save(customer);
    }

    @Test
    @DisplayName("TC-AUTH-3.1: valid request returns 201 with user data")
    void validRequestReturns201() throws Exception {
        String email = "user-" + UUID.randomUUID() + "@vk.com";
        RegisterRequest request = new RegisterRequest(
                email, "MyP@ssw0rd!", "Joe", "User", "+639171234567"
        );

        mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.id").exists())
                .andExpect(jsonPath("$.email").value(email))
                .andExpect(jsonPath("$.firstName").value("Joe"))
                .andExpect(jsonPath("$.lastName").value("User"))
                .andExpect(jsonPath("$.role").value("CUSTOMER"))
                .andExpect(jsonPath("$.active").value(true));
    }

    @Test
    @DisplayName("TC-AUTH-3.2: duplicate email returns 409 with EMAIL_ALREADY_EXISTS")
    void duplicateEmailReturns409() throws Exception {
        String email = "dup-" + UUID.randomUUID() + "@vk.com";
        RegisterRequest first = new RegisterRequest(
                email, "MyP@ssw0rd!", "Dup", "User", null
        );
        mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(first)))
                .andExpect(status().isCreated());

        RegisterRequest duplicate = new RegisterRequest(
                email, "MyP@ssw0rd!", "Dup", "Again", null
        );
        mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(duplicate)))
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
        String email = "leak-" + UUID.randomUUID() + "@vk.com";
        RegisterRequest request = new RegisterRequest(
                email, "MyP@ssw0rd!", "Leak", "Test", null
        );

        mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.passwordHash").doesNotExist())
                .andExpect(jsonPath("$.password").doesNotExist());
    }

    @Test
    @DisplayName("TC-AUTH-PROF-1: PUT /api/auth/me updates firstName, lastName, phone")
    void updateProfileReturns200WithNewValues() throws Exception {
        String email = "prof1-" + UUID.randomUUID() + "@vk.com";
        persistCustomer(email, "MyP@ssw0rd!", "Old", "Name", "+1000000001");
        Cookie session = login(email, "MyP@ssw0rd!");

        UpdateProfileRequest update = new UpdateProfileRequest("New", "Person", "+639171234599");
        mockMvc.perform(put("/api/auth/me")
                        .cookie(session)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(update)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.email").value(email))
                .andExpect(jsonPath("$.firstName").value("New"))
                .andExpect(jsonPath("$.lastName").value("Person"))
                .andExpect(jsonPath("$.phoneNumber").value("+639171234599"));
    }

    @Test
    @DisplayName("TC-AUTH-PROF-2: PUT /api/auth/me with blank firstName returns 400 VALIDATION_FAILED")
    void updateProfileBlankFirstNameReturns400() throws Exception {
        String email = "prof2-" + UUID.randomUUID() + "@vk.com";
        persistCustomer(email, "MyP@ssw0rd!", "A", "B", "+1000000002");
        Cookie session = login(email, "MyP@ssw0rd!");

        String body = """
                {"firstName":"","lastName":"B","phone":"+1000000002"}
                """;
        mockMvc.perform(put("/api/auth/me")
                        .cookie(session)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(body))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errorCode").value("VALIDATION_FAILED"));
    }

    @Test
    @DisplayName("TC-AUTH-PROF-3: PUT /api/auth/me does not change email")
    void updateProfileLeavesEmailUnchanged() throws Exception {
        String email = "prof3-" + UUID.randomUUID() + "@vk.com";
        persistCustomer(email, "MyP@ssw0rd!", "Orig", "User", "+1000000003");
        Cookie session = login(email, "MyP@ssw0rd!");

        UpdateProfileRequest update = new UpdateProfileRequest("Updated", "Profile", "+1000000099");
        mockMvc.perform(put("/api/auth/me")
                        .cookie(session)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(update)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.email").value(email));

        mockMvc.perform(get("/api/auth/me").cookie(session))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.email").value(email))
                .andExpect(jsonPath("$.firstName").value("Updated"));
    }

    @Test
    @DisplayName("TC-AUTH-PROF-5: PUT /api/auth/me while unauthenticated returns 401")
    void updateProfileUnauthenticatedReturns401() throws Exception {
        UpdateProfileRequest update = new UpdateProfileRequest("A", "B", "+1000000000");
        mockMvc.perform(put("/api/auth/me")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(update)))
                .andExpect(status().isUnauthorized());
    }

    @Test
    @DisplayName("TC-AUTH-PWD-1: POST /api/auth/change-password then login with new password works, old fails")
    void changePasswordHappyPath() throws Exception {
        String email = "pwd1-" + UUID.randomUUID() + "@vk.com";
        persistCustomer(email, "OldP@ss1!", "Pwd", "One", "+1000000010");
        Cookie session = login(email, "OldP@ss1!");

        ChangePasswordRequest change = new ChangePasswordRequest("OldP@ss1!", "NewP@ss2!");
        mockMvc.perform(post("/api/auth/change-password")
                        .cookie(session)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(change)))
                .andExpect(status().isNoContent());

        mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_FORM_URLENCODED)
                        .param("email", email)
                        .param("password", "OldP@ss1!"))
                .andExpect(status().isUnauthorized());

        mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_FORM_URLENCODED)
                        .param("email", email)
                        .param("password", "NewP@ss2!"))
                .andExpect(status().isOk());
    }

    @Test
    @DisplayName("TC-AUTH-PWD-2: wrong currentPassword returns 400 INVALID_CURRENT_PASSWORD")
    void changePasswordWrongCurrentReturns400() throws Exception {
        String email = "pwd2-" + UUID.randomUUID() + "@vk.com";
        persistCustomer(email, "RightP@ss!", "Pwd", "Two", "+1000000011");
        Cookie session = login(email, "RightP@ss!");

        ChangePasswordRequest change = new ChangePasswordRequest("WrongP@ss!", "NewP@ss2!");
        mockMvc.perform(post("/api/auth/change-password")
                        .cookie(session)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(change)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errorCode").value("INVALID_CURRENT_PASSWORD"));
    }

    @Test
    @DisplayName("TC-AUTH-PWD-3: newPassword too short returns 400 VALIDATION_FAILED")
    void changePasswordWeakNewReturns400() throws Exception {
        String email = "pwd3-" + UUID.randomUUID() + "@vk.com";
        persistCustomer(email, "MyP@ssw0rd!", "Pwd", "Three", "+1000000012");
        Cookie session = login(email, "MyP@ssw0rd!");

        String body = """
                {"currentPassword":"MyP@ssw0rd!","newPassword":"short"}
                """;
        mockMvc.perform(post("/api/auth/change-password")
                        .cookie(session)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(body))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errorCode").value("VALIDATION_FAILED"));
    }

    @Test
    @DisplayName("TC-AUTH-PWD-4: POST /api/auth/change-password while unauthenticated returns 401")
    void changePasswordUnauthenticatedReturns401() throws Exception {
        ChangePasswordRequest change = new ChangePasswordRequest("a", "bbbbbbbb");
        mockMvc.perform(post("/api/auth/change-password")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(change)))
                .andExpect(status().isUnauthorized());
    }

    @Test
    @Transactional(propagation = Propagation.NOT_SUPPORTED)
    @DisplayName("TC-AUTH-EMAIL-1: registration creates WELCOME notification log (mail disabled)")
    void registration_writesWelcomeNotificationLog() throws Exception {
        long before = notificationLogRepository.count();
        String email = "reg-log-" + UUID.randomUUID() + "@vk.com";
        RegisterRequest request =
                new RegisterRequest(email, "MyP@ssw0rd!", "Log", "User", "+639171234567");
        mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isCreated());
        assertThat(notificationLogRepository.count()).isEqualTo(before + 1);
    }
}
