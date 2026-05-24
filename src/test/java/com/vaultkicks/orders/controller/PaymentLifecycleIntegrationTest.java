package com.vaultkicks.orders.controller;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.vaultkicks.address.entity.Address;
import com.vaultkicks.address.repository.AddressRepository;
import com.vaultkicks.auth.entity.User;
import com.vaultkicks.auth.repository.UserRepository;
import com.vaultkicks.cart.dto.AddCartItemRequest;
import com.vaultkicks.common.enums.PaymentMethod;
import com.vaultkicks.common.enums.PaymentStatus;
import com.vaultkicks.common.enums.UserRole;
import com.vaultkicks.orders.entity.Order;
import com.vaultkicks.orders.entity.Payment;
import com.vaultkicks.orders.repository.OrderRepository;
import com.vaultkicks.orders.repository.PaymentRepository;
import com.vaultkicks.testsupport.SyncAsyncTestConfig;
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
@Import(SyncAsyncTestConfig.class)
@DisplayName("F14 payment lifecycle")
class PaymentLifecycleIntegrationTest {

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

    @Autowired
    private OrderRepository orderRepository;

    @Autowired
    private PaymentRepository paymentRepository;

    @Test
    @DisplayName("authorize at checkout with CREDIT_CARD sets payment AUTHORIZED and order PAID")
    void authorizeAtCheckout_creditCard() throws Exception {
        Cookie session = loginAs("f14-cc@vk.com");
        String orderId = createPendingOrder(session, "f14-cc@vk.com");

        mockMvc.perform(post("/api/checkout/" + orderId + "/pay")
                        .cookie(session)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(payBody(PaymentMethod.CREDIT_CARD)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.orderStatus").value("PAID"))
                .andExpect(jsonPath("$.paymentStatus").value("AUTHORIZED"))
                .andExpect(jsonPath("$.paymentMethod").value("CREDIT_CARD"));

        Payment payment = latestPaymentForOrder(orderId);
        assertThat(payment.getStatus()).isEqualTo(PaymentStatus.AUTHORIZED);
        assertThat(payment.getPaymentMethod()).isEqualTo(PaymentMethod.CREDIT_CARD);
        assertThat(payment.getCapturedAt()).isNull();
    }

    @Test
    @DisplayName("authorize at checkout with PAYMAYA")
    void authorizeAtCheckout_paymaya() throws Exception {
        Cookie session = loginAs("f14-pm@vk.com");
        String orderId = createPendingOrder(session, "f14-pm@vk.com");

        mockMvc.perform(post("/api/checkout/" + orderId + "/pay")
                        .cookie(session)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(payBody(PaymentMethod.PAYMAYA)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.paymentMethod").value("PAYMAYA"))
                .andExpect(jsonPath("$.paymentStatus").value("AUTHORIZED"));

        assertThat(latestPaymentForOrder(orderId).getPaymentMethod()).isEqualTo(PaymentMethod.PAYMAYA);
    }

    @Test
    @DisplayName("authorize at checkout with GCASH")
    void authorizeAtCheckout_gcash() throws Exception {
        Cookie session = loginAs("f14-gc@vk.com");
        String orderId = createPendingOrder(session, "f14-gc@vk.com");

        mockMvc.perform(post("/api/checkout/" + orderId + "/pay")
                        .cookie(session)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(payBody(PaymentMethod.GCASH)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.paymentMethod").value("GCASH"))
                .andExpect(jsonPath("$.paymentStatus").value("AUTHORIZED"));

        assertThat(latestPaymentForOrder(orderId).getPaymentMethod()).isEqualTo(PaymentMethod.GCASH);
    }

    @Test
    @DisplayName("capture runs when lazy resolver transitions PAID to PROCESSING after 1h")
    void captureOnCancelWindowClose() throws Exception {
        Cookie session = loginAs("f14-capture@vk.com");
        String orderId = createPendingOrder(session, "f14-capture@vk.com");

        mockMvc.perform(post("/api/checkout/" + orderId + "/pay")
                        .cookie(session)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(payBody(PaymentMethod.CREDIT_CARD)))
                .andExpect(status().isOk());

        Order order = orderRepository.findById(UUID.fromString(orderId)).orElseThrow();
        order.setPaidAt(LocalDateTime.now().minusMinutes(70));
        orderRepository.save(order);

        mockMvc.perform(get("/api/orders/" + orderId).cookie(session))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("PROCESSING"))
                .andExpect(jsonPath("$.payments[0].status").value("SUCCEEDED"))
                .andExpect(jsonPath("$.payments[0].capturedAt").exists());

        Payment payment = latestPaymentForOrder(orderId);
        assertThat(payment.getStatus()).isEqualTo(PaymentStatus.SUCCEEDED);
        assertThat(payment.getCapturedAt()).isNotNull();
    }

    @Test
    @DisplayName("void authorization on customer cancel within cancel window")
    void voidOnCustomerCancel() throws Exception {
        Cookie session = loginAs("f14-void@vk.com");
        String orderId = createPendingOrder(session, "f14-void@vk.com");

        mockMvc.perform(post("/api/checkout/" + orderId + "/pay")
                        .cookie(session)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(payBody(PaymentMethod.CREDIT_CARD)))
                .andExpect(status().isOk());

        mockMvc.perform(post("/api/orders/" + orderId + "/cancel").cookie(session))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("CANCELLED"));

        Payment payment = latestPaymentForOrder(orderId);
        assertThat(payment.getStatus()).isEqualTo(PaymentStatus.CANCELLED);
        assertThat(payment.getCapturedAt()).isNull();
    }

    @Test
    @DisplayName("payment stays AUTHORIZED while order remains in cancel window")
    void authorizedPaymentUnchangedBeforeWindowClose() throws Exception {
        Cookie session = loginAs("f14-window@vk.com");
        String orderId = createPendingOrder(session, "f14-window@vk.com");

        mockMvc.perform(post("/api/checkout/" + orderId + "/pay")
                        .cookie(session)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(payBody(PaymentMethod.CREDIT_CARD)))
                .andExpect(status().isOk());

        mockMvc.perform(get("/api/orders/" + orderId).cookie(session))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("PAID"))
                .andExpect(jsonPath("$.payments[0].status").value("AUTHORIZED"))
                .andExpect(jsonPath("$.payments[0].capturedAt").doesNotExist());
    }

    @Test
    @DisplayName("pay without paymentMethod returns 400")
    void payWithoutPaymentMethod_returns400() throws Exception {
        Cookie session = loginAs("f14-validate@vk.com");
        String orderId = createPendingOrder(session, "f14-validate@vk.com");

        mockMvc.perform(post("/api/checkout/" + orderId + "/pay")
                        .cookie(session)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{}"))
                .andExpect(status().isBadRequest());
    }

    private static String payBody(PaymentMethod method) {
        return "{\"paymentMethod\":\"" + method.name() + "\"}";
    }

    private Cookie loginAs(String email) throws Exception {
        if (userRepository.findByEmail(email).isEmpty()) {
            User customer = User.builder()
                    .email(email)
                    .passwordHash(passwordEncoder.encode("MyP@ssw0rd!"))
                    .role(UserRole.CUSTOMER)
                    .firstName("F14")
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
        }

        MvcResult result = mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_FORM_URLENCODED)
                        .param("email", email)
                        .param("password", "MyP@ssw0rd!"))
                .andExpect(status().isOk())
                .andReturn();
        return result.getResponse().getCookie("JSESSIONID");
    }

    private String createPendingOrder(Cookie session, String userEmail) throws Exception {
        AddCartItemRequest req = new AddCartItemRequest(UUID.fromString(VERIFIED_VARIANT_ID), 1);
        mockMvc.perform(post("/api/cart/items")
                        .cookie(session)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(req)))
                .andExpect(status().isCreated());

        User u = userRepository.findByEmail(userEmail).orElseThrow();
        UUID addressId = addressRepository.save(Address.builder()
                        .user(u)
                        .recipientName("F14 Ship")
                        .phone("+639171234567")
                        .addressLine1("123 Test St")
                        .city("Cebu City")
                        .province("Cebu")
                        .zipCode("6000")
                        .country("PH")
                        .isDefault(true)
                        .build())
                .getId();

        MvcResult initiate = mockMvc.perform(post("/api/checkout/initiate")
                        .cookie(session)
                        .header("Idempotency-Key", UUID.randomUUID().toString())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"addressId\":\"" + addressId + "\"}"))
                .andExpect(status().isCreated())
                .andReturn();

        return objectMapper.readTree(initiate.getResponse().getContentAsString())
                .get("orderId")
                .asText();
    }

    private Payment latestPaymentForOrder(String orderId) {
        return paymentRepository.findByOrderIdOrderByCreatedAtDesc(UUID.fromString(orderId)).get(0);
    }
}
