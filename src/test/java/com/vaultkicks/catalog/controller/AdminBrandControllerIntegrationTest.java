package com.vaultkicks.catalog.controller;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.vaultkicks.auth.entity.User;
import com.vaultkicks.auth.repository.UserRepository;
import com.vaultkicks.catalog.dto.CreateBrandRequest;
import com.vaultkicks.common.enums.UserRole;
import jakarta.servlet.http.Cookie;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.transaction.annotation.Transactional;

import java.lang.reflect.Field;
import java.time.LocalDateTime;
import java.util.UUID;

import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
@Transactional
@DisplayName("Admin brand endpoints")
class AdminBrandControllerIntegrationTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private PasswordEncoder passwordEncoder;

    private Cookie loginAsAdmin() throws Exception {
        User admin = User.builder()
                .email("admin-brands@vk.com")
                .passwordHash(passwordEncoder.encode("AdminP@ss123"))
                .role(UserRole.ADMIN)
                .firstName("Admin")
                .lastName("Brands")
                .active(true)
                .build();
        try {
            Field idField = User.class.getSuperclass().getDeclaredField("id");
            idField.setAccessible(true);
            idField.set(admin, UUID.randomUUID());
            Field createdAtField = User.class.getSuperclass().getDeclaredField("createdAt");
            createdAtField.setAccessible(true);
            createdAtField.set(admin, LocalDateTime.now());
        } catch (Exception e) {
            throw new RuntimeException(e);
        }
        userRepository.save(admin);

        MvcResult result = mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_FORM_URLENCODED)
                        .param("email", "admin-brands@vk.com")
                        .param("password", "AdminP@ss123"))
                .andExpect(status().isOk())
                .andReturn();
        return result.getResponse().getCookie("JSESSIONID");
    }

    @Test
    @DisplayName("GET /api/admin/brands returns seeded brands sorted alphabetically")
    void listBrandsReturnsSeededSorted() throws Exception {
        Cookie session = loginAsAdmin();

        mockMvc.perform(get("/api/admin/brands").cookie(session))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(9))
                .andExpect(jsonPath("$[0].name").value("Adidas"))
                .andExpect(jsonPath("$[8].name").value("Vans"));
    }

    @Test
    @DisplayName("POST /api/admin/brands creates a new brand")
    void createBrandCreatesNewBrand() throws Exception {
        Cookie session = loginAsAdmin();
        CreateBrandRequest request = new CreateBrandRequest("Reebok");

        mockMvc.perform(post("/api/admin/brands")
                        .cookie(session)
                        .with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.name").value("Reebok"));
    }

    @Test
    @DisplayName("POST /api/admin/brands rejects duplicates case-insensitively")
    void createBrandRejectsDuplicateCaseInsensitive() throws Exception {
        Cookie session = loginAsAdmin();
        CreateBrandRequest request = new CreateBrandRequest("nike");

        mockMvc.perform(post("/api/admin/brands")
                        .cookie(session)
                        .with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errorCode").value("BRAND_ALREADY_EXISTS"));
    }
}
