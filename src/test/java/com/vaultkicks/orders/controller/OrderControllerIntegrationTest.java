package com.vaultkicks.orders.controller;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.vaultkicks.address.entity.Address;
import com.vaultkicks.address.repository.AddressRepository;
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

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
@Transactional
@DisplayName("Order endpoints")
class OrderControllerIntegrationTest {

    private static final String VERIFIED_VARIANT_ID = "a1000001-1111-1111-1111-111111111102";

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private PasswordEncoder passwordEncoder;

    @Autowired
    private AddressRepository addressRepository;

    private Cookie loginAs(String email) throws Exception {
        User customer = User.builder()
                .email(email)
                .passwordHash(passwordEncoder.encode("MyP@ssw0rd!"))
                .role(UserRole.CUSTOMER)
                .firstName("Order")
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
                        .param("email", email)
                        .param("password", "MyP@ssw0rd!"))
                .andExpect(status().isOk())
                .andReturn();
        return result.getResponse().getCookie("JSESSIONID");
    }

    private String createOrderForUser(Cookie session, String userEmail) throws Exception {
        // Add an item, then initiate checkout.
        AddCartItemRequest req = new AddCartItemRequest(UUID.fromString(VERIFIED_VARIANT_ID), 1);
        mockMvc.perform(post("/api/cart/items")
                        .cookie(session)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(req)))
                .andExpect(status().isCreated());

        User u = userRepository.findByEmail(userEmail).orElseThrow();
        UUID addressId = addressRepository.save(Address.builder()
                        .user(u)
                        .recipientName("Order Ship To")
                        .phone("+639171234567")
                        .addressLine1("123 Test St")
                        .city("Quezon City")
                        .province("NCR")
                        .zipCode("1100")
                        .country("PH")
                        .isDefault(true)
                        .build())
                .getId();
        String checkoutBody = "{\"addressId\":\"" + addressId + "\"}";

        MvcResult initiate = mockMvc.perform(post("/api/checkout/initiate")
                        .cookie(session)
                        .header("Idempotency-Key", UUID.randomUUID().toString())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(checkoutBody))
                .andExpect(status().isCreated())
                .andReturn();

        return objectMapper.readTree(initiate.getResponse().getContentAsString())
                .get("orderId").asText();
    }

    @Test
    @DisplayName("TC-ORD-1: unauthenticated GET /api/orders returns 401")
    void unauthenticatedReturns401() throws Exception {
        mockMvc.perform(get("/api/orders"))
                .andExpect(status().isUnauthorized());
    }

    @Test
    @DisplayName("TC-ORD-2: order history is empty for new customer")
    void emptyOrderHistory() throws Exception {
        Cookie session = loginAs("orders-test-empty@vk.com");

        mockMvc.perform(get("/api/orders").cookie(session))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content").isArray())
                .andExpect(jsonPath("$.content.length()").value(0))
                .andExpect(jsonPath("$.totalElements").value(0));
    }

    @Test
    @DisplayName("TC-ORD-3: GET /api/orders returns customer's orders newest first")
    void orderHistoryAfterCheckout() throws Exception {
        Cookie session = loginAs("orders-test-history@vk.com");
        String orderId = createOrderForUser(session, "orders-test-history@vk.com");

        mockMvc.perform(get("/api/orders").cookie(session))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalElements").value(1))
                .andExpect(jsonPath("$.content[0].id").value(orderId))
                .andExpect(jsonPath("$.content[0].status").value("PENDING_PAYMENT"))
                .andExpect(jsonPath("$.content[0].itemCount").value(1));
    }

    @Test
    @DisplayName("TC-ORD-4: GET /api/orders/{id} returns full detail")
    void orderDetail() throws Exception {
        Cookie session = loginAs("orders-test-detail@vk.com");
        String orderId = createOrderForUser(session, "orders-test-detail@vk.com");

        mockMvc.perform(get("/api/orders/" + orderId).cookie(session))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id").value(orderId))
                .andExpect(jsonPath("$.items").isArray())
                .andExpect(jsonPath("$.items.length()").value(1))
                .andExpect(jsonPath("$.items[0].productSku").value("NK-AJ1-RB"))
                .andExpect(jsonPath("$.items[0].sizeLabel").value("US 9"))
                .andExpect(jsonPath("$.items[0].quantity").value(1))
                .andExpect(jsonPath("$.payments").isArray());
    }

    @Test
    @DisplayName("TC-ORD-5: GET /api/orders/{id} for nonexistent order returns 404")
    void nonexistentOrderReturns404() throws Exception {
        Cookie session = loginAs("orders-test-404@vk.com");

        mockMvc.perform(get("/api/orders/" + UUID.randomUUID()).cookie(session))
                .andExpect(status().isNotFound());
    }

    @Test
    @DisplayName("TC-ORD-6: customer A cannot see customer B's order (returns 404 not 403)")
    void cannotSeeOtherCustomerOrder() throws Exception {
        Cookie sessionA = loginAs("orders-test-a@vk.com");
        String orderIdA = createOrderForUser(sessionA, "orders-test-a@vk.com");

        Cookie sessionB = loginAs("orders-test-b@vk.com");

        // Customer B asks for customer A's order. We return 404 (not 403) to avoid
        // leaking the existence of the order to non-owners.
        mockMvc.perform(get("/api/orders/" + orderIdA).cookie(sessionB))
                .andExpect(status().isNotFound());
    }
}
