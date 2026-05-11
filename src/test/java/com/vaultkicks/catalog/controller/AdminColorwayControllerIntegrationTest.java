package com.vaultkicks.catalog.controller;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.vaultkicks.auth.entity.User;
import com.vaultkicks.auth.repository.UserRepository;
import com.vaultkicks.catalog.dto.CreateVariantInput;
import com.vaultkicks.catalog.dto.admin.CreateColorwayInput;
import com.vaultkicks.catalog.dto.admin.UpdateColorwayInput;
import com.vaultkicks.catalog.repository.ColorwayRepository;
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
import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;

import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
@Transactional
@DisplayName("Admin colorway endpoints (F10b)")
class AdminColorwayControllerIntegrationTest {

    private static final UUID AJ1_PRODUCT_ID =
            UUID.fromString("11111111-1111-1111-1111-111111111111");
    private static final UUID YEEZY_PRODUCT_ID =
            UUID.fromString("22222222-2222-2222-2222-222222222222");

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private PasswordEncoder passwordEncoder;

    @Autowired
    private ColorwayRepository colorwayRepository;

    private Cookie loginAsAdmin() throws Exception {
        User admin = User.builder()
                .email("admin-cw@vk.com")
                .passwordHash(passwordEncoder.encode("AdminP@ss123"))
                .role(UserRole.ADMIN)
                .firstName("Admin")
                .lastName("Colorway")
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
                .param("email", "admin-cw@vk.com")
                .param("password", "AdminP@ss123"))
                .andExpect(status().isOk())
                .andReturn();
        return result.getResponse().getCookie("JSESSIONID");
    }

    private UUID aj1ColorwayId() {
        return colorwayRepository.findByProduct_IdOrderByCreatedAtAsc(AJ1_PRODUCT_ID).get(0).getId();
    }

    @Test
    @DisplayName("GET /colorways returns all colorways for product ordered by createdAt")
    void list_returnsAll() throws Exception {
        Cookie session = loginAsAdmin();

        mockMvc.perform(get("/api/admin/products/" + AJ1_PRODUCT_ID + "/colorways").cookie(session))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(1))
                .andExpect(jsonPath("$[0].sku").value("NK-AJ1-RB"))
                .andExpect(jsonPath("$[0].active").value(true));
    }

    @Test
    @DisplayName("POST /colorways creates new colorway under existing product")
    void create_succeeds() throws Exception {
        Cookie session = loginAsAdmin();
        String sku = "CW-NEW-" + UUID.randomUUID().toString().substring(0, 8);

        CreateColorwayInput body = new CreateColorwayInput(
                sku,
                "Shadow",
                new BigDecimal("199.99"),
                List.of(new CreateVariantInput("US 9", 5, null)),
                null);

        mockMvc.perform(post("/api/admin/products/" + AJ1_PRODUCT_ID + "/colorways")
                        .cookie(session)
                        .with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(body)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.sku").value(sku))
                .andExpect(jsonPath("$.name").value("Shadow"))
                .andExpect(jsonPath("$.active").value(true));
    }

    @Test
    @DisplayName("POST /colorways with duplicate SKU returns 400 SKU_ALREADY_EXISTS")
    void create_duplicateSku_returns400() throws Exception {
        Cookie session = loginAsAdmin();

        CreateColorwayInput body = new CreateColorwayInput(
                "NK-AJ1-RB",
                "Dup",
                new BigDecimal("100.00"),
                List.of(new CreateVariantInput("US 8", 1, null)),
                null);

        mockMvc.perform(post("/api/admin/products/" + AJ1_PRODUCT_ID + "/colorways")
                        .cookie(session)
                        .with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(body)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errorCode").value("SKU_ALREADY_EXISTS"));
    }

    @Test
    @DisplayName("PATCH /colorways/{id} can update name and basePrice")
    void update_succeeds() throws Exception {
        Cookie session = loginAsAdmin();
        UUID cwId = aj1ColorwayId();

        UpdateColorwayInput body = new UpdateColorwayInput("Chicago Updated", new BigDecimal("8600.00"), null);

        mockMvc.perform(patch("/api/admin/products/" + AJ1_PRODUCT_ID + "/colorways/" + cwId)
                        .cookie(session)
                        .with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(body)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.name").value("Chicago Updated"))
                .andExpect(jsonPath("$.basePrice").value(8600.00));
    }

    @Test
    @DisplayName("PATCH /colorways/{id} with active=false on last active colorway returns 400 CANNOT_DEACTIVATE_LAST_COLORWAY")
    void update_cannotDeactivateLast_returns400() throws Exception {
        Cookie session = loginAsAdmin();
        UUID cwId = aj1ColorwayId();

        UpdateColorwayInput body = new UpdateColorwayInput(null, null, false);

        mockMvc.perform(patch("/api/admin/products/" + AJ1_PRODUCT_ID + "/colorways/" + cwId)
                        .cookie(session)
                        .with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(body)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errorCode").value("CANNOT_DEACTIVATE_LAST_COLORWAY"));
    }

    @Test
    @DisplayName("PATCH /colorways/{id} from different product returns 404")
    void update_wrongProduct_returns404() throws Exception {
        Cookie session = loginAsAdmin();
        UUID cwId = aj1ColorwayId();

        UpdateColorwayInput body = new UpdateColorwayInput("Hacked", null, null);

        mockMvc.perform(patch("/api/admin/products/" + YEEZY_PRODUCT_ID + "/colorways/" + cwId)
                        .cookie(session)
                        .with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(body)))
                .andExpect(status().isNotFound());
    }
}
