package com.vaultkicks.cart.controller;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.vaultkicks.auth.entity.User;
import com.vaultkicks.auth.repository.UserRepository;
import com.vaultkicks.cart.dto.AddCartItemRequest;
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

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
@Transactional
@DisplayName("Cart endpoints")
class CartControllerIntegrationTest {

    private static final String VERIFIED_VARIANT_ID = "a1000001-1111-1111-1111-111111111102";
    private static final String PENDING_VARIANT_ID = "a4000004-4444-4444-4444-444444444401";

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private PasswordEncoder passwordEncoder;

    private Cookie loginAsCustomer() throws Exception {
        User customer = User.builder()
            .email("cart-test@vk.com")
            .passwordHash(passwordEncoder.encode("MyP@ssw0rd!"))
            .role(UserRole.CUSTOMER)
            .firstName("Cart")
            .lastName("Tester")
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
                .param("email", "cart-test@vk.com")
                .param("password", "MyP@ssw0rd!"))
            .andExpect(status().isOk())
            .andReturn();
        return result.getResponse().getCookie("JSESSIONID");
    }

    @Test
    @DisplayName("TC-CART-1: unauthenticated GET /api/cart returns 401")
    void unauthenticatedReturns401() throws Exception {
        mockMvc.perform(get("/api/cart"))
            .andExpect(status().isUnauthorized());
    }

    @Test
    @DisplayName("TC-CART-2: GET /api/cart for new user returns empty cart")
    void emptyCartForNewUser() throws Exception {
        Cookie session = loginAsCustomer();

        mockMvc.perform(get("/api/cart").cookie(session))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.items").isArray())
            .andExpect(jsonPath("$.items.length()").value(0))
            .andExpect(jsonPath("$.totalItemCount").value(0));
    }

    @Test
    @DisplayName("TC-CART-3: add verified product to cart returns 201")
    void addVerifiedProduct() throws Exception {
        Cookie session = loginAsCustomer();

        AddCartItemRequest req = new AddCartItemRequest(UUID.fromString(VERIFIED_VARIANT_ID), 1);

        mockMvc.perform(post("/api/cart/items")
                .cookie(session)
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(req)))
            .andExpect(status().isCreated())
            .andExpect(jsonPath("$.items.length()").value(1))
            .andExpect(jsonPath("$.items[0].quantity").value(1))
            .andExpect(jsonPath("$.totalItemCount").value(1));
    }

    @Test
    @DisplayName("TC-CART-4: cannot add PENDING product to cart (IC-03)")
    void cannotAddPendingProduct() throws Exception {
        Cookie session = loginAsCustomer();

        AddCartItemRequest req = new AddCartItemRequest(UUID.fromString(PENDING_VARIANT_ID), 1);

        mockMvc.perform(post("/api/cart/items")
                .cookie(session)
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(req)))
            .andExpect(status().isBadRequest())
            .andExpect(jsonPath("$.errorCode").value("INVALID_INPUT"));
    }

    @Test
    @DisplayName("TC-CART-5: adding same variant increments quantity")
    void addSameVariantIncrements() throws Exception {
        Cookie session = loginAsCustomer();

        AddCartItemRequest req1 = new AddCartItemRequest(UUID.fromString(VERIFIED_VARIANT_ID), 2);
        AddCartItemRequest req2 = new AddCartItemRequest(UUID.fromString(VERIFIED_VARIANT_ID), 1);

        mockMvc.perform(post("/api/cart/items").cookie(session)
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(req1)))
            .andExpect(status().isCreated());

        mockMvc.perform(post("/api/cart/items").cookie(session)
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(req2)))
            .andExpect(status().isCreated())
            .andExpect(jsonPath("$.items.length()").value(1))
            .andExpect(jsonPath("$.items[0].quantity").value(3))
            .andExpect(jsonPath("$.totalItemCount").value(3));
    }

    @Test
    @DisplayName("TC-CART-6: cannot add quantity exceeding max (10)")
    void cannotExceedMaxQuantity() throws Exception {
        Cookie session = loginAsCustomer();

        AddCartItemRequest req = new AddCartItemRequest(UUID.fromString(VERIFIED_VARIANT_ID), 11);

        mockMvc.perform(post("/api/cart/items")
                .cookie(session)
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(req)))
            .andExpect(status().isBadRequest());
    }

    @Test
    @DisplayName("TC-CART-7: clear cart empties items")
    void clearCartEmptiesItems() throws Exception {
        Cookie session = loginAsCustomer();

        AddCartItemRequest add = new AddCartItemRequest(UUID.fromString(VERIFIED_VARIANT_ID), 1);
        mockMvc.perform(post("/api/cart/items").cookie(session)
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(add)))
            .andExpect(status().isCreated());

        mockMvc.perform(delete("/api/cart").cookie(session))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.items.length()").value(0));
    }
}
