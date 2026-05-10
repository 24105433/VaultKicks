package com.vaultkicks.catalog.controller;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.vaultkicks.auth.entity.User;
import com.vaultkicks.auth.repository.UserRepository;
import com.vaultkicks.catalog.dto.CreateVariantInput;
import com.vaultkicks.catalog.dto.admin.*;
import com.vaultkicks.catalog.repository.ColorwayRepository;
import com.vaultkicks.catalog.repository.ProductRepository;
import com.vaultkicks.common.enums.ProductCondition;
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

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/**
 * Tests use the H2 test profile with V4 seed data already applied.
 * The test database has admin user implicitly registered via the test setup.
 */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
@Transactional
@DisplayName("Admin catalog endpoints + verification workflow")
class AdminCatalogControllerIntegrationTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private PasswordEncoder passwordEncoder;

    @Autowired
    private ProductRepository productRepository;

    @Autowired
    private ColorwayRepository colorwayRepository;

    private Cookie loginAsAdmin() throws Exception {
        // Register admin user directly in DB
        User admin = User.builder()
            .email("admin@vk.com")
            .passwordHash(passwordEncoder.encode("AdminP@ss123"))
            .role(UserRole.ADMIN)
            .firstName("Admin")
            .lastName("Test")
            .active(true)
            .build();
        try {
            Field idField = User.class.getSuperclass().getDeclaredField("id");
            idField.setAccessible(true);
            idField.set(admin, UUID.randomUUID());
            Field createdAtField = User.class.getSuperclass().getDeclaredField("createdAt");
            createdAtField.setAccessible(true);
            createdAtField.set(admin, LocalDateTime.now());
        } catch (Exception e) { throw new RuntimeException(e); }
        userRepository.save(admin);

        MvcResult result = mockMvc.perform(post("/api/auth/login")
                .contentType(MediaType.APPLICATION_FORM_URLENCODED)
                .param("email", "admin@vk.com")
                .param("password", "AdminP@ss123"))
            .andExpect(status().isOk())
            .andReturn();
        return result.getResponse().getCookie("JSESSIONID");
    }

    private static CreateProductRequest buildCreateRequest(
            String sku,
            String brand,
            String model,
            String colorwayName,
            String description,
            ProductCondition condition,
            BigDecimal basePrice,
            List<CreateVariantInput> variants) {
        return new CreateProductRequest(
                brand,
                model,
                description,
                condition,
                new CreateColorwayInput(
                        sku,
                        colorwayName != null ? colorwayName : "Default",
                        basePrice,
                        variants,
                        null));
    }

    @Test
    @DisplayName("TC-ADM-CAT-1: unauthenticated POST /api/admin/products returns 401")
    void unauthenticatedReturns401() throws Exception {
        CreateProductRequest req = buildCreateRequest(
            "TEST-001", "Nike", "TestModel", "Black", "desc",
            ProductCondition.NEW, new BigDecimal("100.00"),
            List.of(new CreateVariantInput("US 9", 10, null)));

        mockMvc.perform(post("/api/admin/products")
                .with(csrf())
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(req)))
            .andExpect(status().isUnauthorized());
    }

    @Test
    @DisplayName("TC-ADM-CAT-2: admin can create new product (status=PENDING)")
    void adminCreatesProductWithPendingStatus() throws Exception {
        Cookie session = loginAsAdmin();

        CreateProductRequest req = buildCreateRequest(
            "TEST-NEW-001", "Nike", "TestModel", "Black", "Test description",
            ProductCondition.NEW, new BigDecimal("9999.99"),
            List.of(new CreateVariantInput("US 9", 10, null)));

        mockMvc.perform(post("/api/admin/products")
                .cookie(session)
                .with(csrf())
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(req)))
            .andExpect(status().isCreated())
            .andExpect(jsonPath("$.sku").value("TEST-NEW-001"))
            .andExpect(jsonPath("$.verificationStatus").value("PENDING"))
            .andExpect(jsonPath("$.active").value(true))
            .andExpect(jsonPath("$.sizeVariants.length()").value(1))
            .andExpect(jsonPath("$.sizeVariants[0].sizeLabel").value("US 9"))
            .andExpect(jsonPath("$.sizeVariants[0].stockOnHand").value(10))
            .andExpect(jsonPath("$.colorways.length()").value(1));
    }

    @Test
    @DisplayName("createProduct with first colorway creates product+colorway+variants atomically")
    void createProduct_withMultipleVariants_createsAll() throws Exception {
        Cookie session = loginAsAdmin();

        CreateProductRequest req = buildCreateRequest(
            "TEST-MULTI-VARS-001",
            "Nike",
            "Multi Model",
            "Black",
            "desc",
            ProductCondition.NEW,
            new BigDecimal("100.00"),
            List.of(
                new CreateVariantInput("US 8", 3, null),
                new CreateVariantInput("US 9", 4, null),
                new CreateVariantInput("US 10", 5, null)
            ));

        mockMvc.perform(post("/api/admin/products")
                .cookie(session)
                .with(csrf())
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(req)))
            .andExpect(status().isCreated())
            .andExpect(jsonPath("$.sku").value("TEST-MULTI-VARS-001"))
            .andExpect(jsonPath("$.sizeVariants.length()").value(3));
    }

    @Test
    @DisplayName("createProduct with empty firstColorway.variants array returns 400")
    void createProduct_emptyVariants_returns400() throws Exception {
        Cookie session = loginAsAdmin();

        CreateProductRequest req = new CreateProductRequest(
            "Nike",
            "Model",
            null,
            ProductCondition.NEW,
            new CreateColorwayInput(
                "TEST-EMPTY-VAR-001",
                "Grey",
                new BigDecimal("50.00"),
                List.of(),
                null));

        mockMvc.perform(post("/api/admin/products")
                .cookie(session)
                .with(csrf())
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(req)))
            .andExpect(status().isBadRequest())
            .andExpect(jsonPath("$.errorCode").value("VALIDATION_FAILED"))
            .andExpect(jsonPath("$.fieldErrors[?(@.field=='firstColorway.variants')]").exists());
    }

    @Test
    @DisplayName("createProduct with duplicate size labels returns 400 with errorCode DUPLICATE_SIZE_LABEL")
    void createProduct_duplicateSizeLabels_returns400() throws Exception {
        Cookie session = loginAsAdmin();

        String sku = "TEST-DUP-LABEL-001";
        assertThat(colorwayRepository.findBySkuIgnoreCase(sku)).isEmpty();

        CreateProductRequest req = new CreateProductRequest(
            "Nike",
            "Model",
            null,
            ProductCondition.NEW,
            new CreateColorwayInput(
                sku,
                "X",
                new BigDecimal("50.00"),
                List.of(
                    new CreateVariantInput("US 9", 5, null),
                    new CreateVariantInput("US 9", 3, null)
                ),
                null));

        mockMvc.perform(post("/api/admin/products")
                .cookie(session)
                .with(csrf())
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(req)))
            .andExpect(status().isBadRequest())
            .andExpect(jsonPath("$.errorCode").value("DUPLICATE_SIZE_LABEL"));

        assertThat(colorwayRepository.findBySkuIgnoreCase(sku)).isEmpty();
    }

    @Test
    @DisplayName("createProduct with null firstColorway returns 400")
    void createProduct_nullFirstColorway_returns400() throws Exception {
        Cookie session = loginAsAdmin();

        String body = """
                {"brand":"Nike","model":"X","description":null,"condition":"NEW","firstColorway":null}
                """;

        mockMvc.perform(post("/api/admin/products")
                .cookie(session)
                .with(csrf())
                .contentType(MediaType.APPLICATION_JSON)
                .content(body))
            .andExpect(status().isBadRequest())
            .andExpect(jsonPath("$.errorCode").value("VALIDATION_FAILED"));
    }

    @Test
    @DisplayName("TC-ADM-CAT-3: duplicate SKU returns 400")
    void duplicateSkuReturns400() throws Exception {
        Cookie session = loginAsAdmin();

        // V4 seed has 'NK-AJ1-RB' already
        CreateProductRequest req = buildCreateRequest(
            "NK-AJ1-RB", "Adidas", "AnotherModel", "Red", "dup",
            ProductCondition.NEW, new BigDecimal("100.00"),
            List.of(new CreateVariantInput("US 9", 10, null)));

        mockMvc.perform(post("/api/admin/products")
                .cookie(session)
                .with(csrf())
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(req)))
            .andExpect(status().isBadRequest());
    }

    @Test
    @DisplayName("TC-ADM-CAT-4: verification workflow PENDING → AUTHENTIC_VERIFIED")
    void verifyChangesStatusToVerified() throws Exception {
        Cookie session = loginAsAdmin();

        // V4 seed has Dunk Panda (44444444-...) in PENDING state
        VerifyProductRequest req = new VerifyProductRequest("Looks legit");

        mockMvc.perform(post("/api/admin/products/44444444-4444-4444-4444-444444444444/verify")
                .cookie(session)
                .with(csrf())
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(req)))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.verificationStatus").value("AUTHENTIC_VERIFIED"));
    }

    @Test
    @DisplayName("TC-ADM-CAT-5: rejection workflow PENDING → REJECTED with mandatory reason")
    void rejectRequiresReason() throws Exception {
        Cookie session = loginAsAdmin();

        RejectProductRequest emptyReason = new RejectProductRequest("");

        mockMvc.perform(post("/api/admin/products/44444444-4444-4444-4444-444444444444/reject")
                .cookie(session)
                .with(csrf())
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(emptyReason)))
            .andExpect(status().isBadRequest());
    }

    @Test
    @DisplayName("TC-ADM-CAT-6: admin can see PENDING products in list (vs public hides them)")
    void adminSeesAllProductsIncludingPending() throws Exception {
        Cookie session = loginAsAdmin();

        // V4 seed has 4 products total (3 verified + 1 PENDING)
        mockMvc.perform(get("/api/admin/products").cookie(session))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.content.length()").value(4));
    }
}
