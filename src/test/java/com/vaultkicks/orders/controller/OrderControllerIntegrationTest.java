package com.vaultkicks.orders.controller;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.vaultkicks.address.entity.Address;
import com.vaultkicks.address.repository.AddressRepository;
import com.vaultkicks.auth.entity.User;
import com.vaultkicks.auth.repository.UserRepository;
import com.vaultkicks.cart.dto.AddCartItemRequest;
import com.vaultkicks.catalog.repository.SizeVariantRepository;
import com.vaultkicks.common.enums.OrderStatus;
import com.vaultkicks.common.enums.UserRole;
import com.vaultkicks.orders.entity.Order;
import com.vaultkicks.orders.repository.OrderRepository;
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

import static org.assertj.core.api.Assertions.assertThat;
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

    private static final String PAY_BODY_CREDIT_CARD = "{\"paymentMethod\":\"CREDIT_CARD\"}";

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

    @Autowired
    private OrderRepository orderRepository;

    @Autowired
    private SizeVariantRepository sizeVariantRepository;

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
                        .city("Cebu City")
                        .province("Cebu")
                        .zipCode("6000")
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

    private void payOrder(Cookie session, String orderId) throws Exception {
        mockMvc.perform(post("/api/checkout/" + orderId + "/pay")
                        .cookie(session)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(PAY_BODY_CREDIT_CARD))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.orderStatus").value("PAID"));
    }

    private Order loadOrder(String orderId) {
        return orderRepository.findById(UUID.fromString(orderId)).orElseThrow();
    }

    private void setOrderPaidState(String orderId, OrderStatus status, LocalDateTime paidAt) {
        Order order = loadOrder(orderId);
        order.setStatus(status);
        order.setPaidAt(paidAt);
        orderRepository.save(order);
    }

    private int committedQtyForVerifiedVariant() {
        return sizeVariantRepository.findById(UUID.fromString(VERIFIED_VARIANT_ID))
                .orElseThrow()
                .getCommittedQty();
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

    @Test
    @DisplayName("cancel_when_paid_within_1h_succeeds_and_decrements_committed_qty")
    void cancel_when_paid_within_1h_succeeds_and_decrements_committed_qty() throws Exception {
        Cookie session = loginAs("orders-cancel-paid@vk.com");

        // Capture baseline BEFORE any reservation activity for this order
        int committedBaseline = committedQtyForVerifiedVariant();

        String orderId = createOrderForUser(session, "orders-cancel-paid@vk.com");
        // After initiate: committed_qty = baseline + 1 (reservation created)
        assertThat(committedQtyForVerifiedVariant()).isEqualTo(committedBaseline + 1);

        payOrder(session, orderId);
        // After pay: committed_qty unchanged (reservations flip to CONSUMED, no qty change)
        assertThat(committedQtyForVerifiedVariant()).isEqualTo(committedBaseline + 1);

        mockMvc.perform(post("/api/orders/" + orderId + "/cancel").cookie(session))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("CANCELLED"))
                .andExpect(jsonPath("$.cancelledAt").exists());

        // After cancel: committed_qty returned to baseline
        assertThat(committedQtyForVerifiedVariant()).isEqualTo(committedBaseline);
        assertThat(loadOrder(orderId).getStatus()).isEqualTo(OrderStatus.CANCELLED);
    }

    @Test
    @DisplayName("cancel_when_paid_but_lazy_transition_to_processing_returns_409")
    void cancel_when_paid_but_lazy_transition_to_processing_returns_409() throws Exception {
        Cookie session = loginAs("orders-cancel-lazy@vk.com");
        String orderId = createOrderForUser(session, "orders-cancel-lazy@vk.com");
        payOrder(session, orderId);
        setOrderPaidState(orderId, OrderStatus.PAID, LocalDateTime.now().minusMinutes(70));

        mockMvc.perform(post("/api/orders/" + orderId + "/cancel").cookie(session))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.errorCode").value("ORDER_NOT_CANCELLABLE"))
                .andExpect(jsonPath("$.currentStatus").value("PROCESSING"));

        assertThat(loadOrder(orderId).getStatus()).isEqualTo(OrderStatus.PROCESSING);
    }

    @Test
    @DisplayName("cancel_when_already_processing_returns_409")
    void cancel_when_already_processing_returns_409() throws Exception {
        Cookie session = loginAs("orders-cancel-processing@vk.com");
        String orderId = createOrderForUser(session, "orders-cancel-processing@vk.com");
        payOrder(session, orderId);
        setOrderPaidState(orderId, OrderStatus.PROCESSING, LocalDateTime.now().minusMinutes(90));

        mockMvc.perform(post("/api/orders/" + orderId + "/cancel").cookie(session))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.errorCode").value("ORDER_NOT_CANCELLABLE"))
                .andExpect(jsonPath("$.currentStatus").value("PROCESSING"));
    }

    @Test
    @DisplayName("cancel_when_already_cancelled_returns_409")
    void cancel_when_already_cancelled_returns_409() throws Exception {
        Cookie session = loginAs("orders-cancel-already@vk.com");
        String orderId = createOrderForUser(session, "orders-cancel-already@vk.com");
        payOrder(session, orderId);
        Order order = loadOrder(orderId);
        order.setStatus(OrderStatus.CANCELLED);
        order.setCancelledAt(LocalDateTime.now());
        orderRepository.save(order);

        mockMvc.perform(post("/api/orders/" + orderId + "/cancel").cookie(session))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.errorCode").value("ORDER_NOT_CANCELLABLE"))
                .andExpect(jsonPath("$.currentStatus").value("CANCELLED"));
    }

    @Test
    @DisplayName("cancel_by_non_owner_returns_404")
    void cancel_by_non_owner_returns_404() throws Exception {
        Cookie sessionA = loginAs("orders-cancel-owner@vk.com");
        String orderId = createOrderForUser(sessionA, "orders-cancel-owner@vk.com");
        payOrder(sessionA, orderId);

        Cookie sessionB = loginAs("orders-cancel-other@vk.com");

        mockMvc.perform(post("/api/orders/" + orderId + "/cancel").cookie(sessionB))
                .andExpect(status().isNotFound());
    }

    @Test
    @DisplayName("get_order_persists_lazy_transition_to_db")
    void get_order_persists_lazy_transition_to_db() throws Exception {
        Cookie session = loginAs("orders-lazy-persist@vk.com");
        String orderId = createOrderForUser(session, "orders-lazy-persist@vk.com");
        payOrder(session, orderId);
        setOrderPaidState(orderId, OrderStatus.PAID, LocalDateTime.now().minusHours(5));

        mockMvc.perform(get("/api/orders/" + orderId).cookie(session))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("DELIVERED"));

        orderRepository.flush();
        assertThat(loadOrder(orderId).getStatus()).isEqualTo(OrderStatus.DELIVERED);
    }
}
