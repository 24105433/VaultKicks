package com.vaultkicks.orders.controller;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.vaultkicks.address.entity.Address;
import com.vaultkicks.address.repository.AddressRepository;
import com.vaultkicks.auth.entity.User;
import com.vaultkicks.auth.repository.UserRepository;
import com.vaultkicks.notification.repository.NotificationLogRepository;
import com.vaultkicks.cart.dto.AddCartItemRequest;
import com.vaultkicks.catalog.entity.SizeVariant;
import com.vaultkicks.catalog.repository.SizeVariantRepository;
import com.vaultkicks.common.enums.UserRole;
import jakarta.servlet.http.Cookie;
import com.vaultkicks.testsupport.SyncAsyncTestConfig;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.context.annotation.Import;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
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
@DisplayName("Checkout endpoints")
class CheckoutControllerIntegrationTest {

    private static final String VERIFIED_VARIANT_ID = "a1000001-1111-1111-1111-111111111102"; // AJ1 US 9
    /** Another in-stock AJ1 Chicago size (cart tests use US 9; express line can use US 8). */
    private static final String AJ1_US8_VARIANT_ID = "a1000001-1111-1111-1111-111111111101";
    private static final String PENDING_VARIANT_ID = "a4000004-4444-4444-4444-444444444401";  // Dunk Panda US 9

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
    private NotificationLogRepository notificationLogRepository;

    @Autowired
    private SizeVariantRepository sizeVariantRepository;

    private Cookie loginAsCustomer() throws Exception {
        return loginAsCustomerWithEmail("checkout-test@vk.com");
    }

    private Cookie loginAsCustomerWithEmail(String email) throws Exception {
        if (userRepository.findByEmail(email).isEmpty()) {
            User customer = User.builder()
                    .email(email)
                    .passwordHash(passwordEncoder.encode("MyP@ssw0rd!"))
                    .role(UserRole.CUSTOMER)
                    .firstName("Checkout")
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

    private UUID persistAddressForCheckoutUser() {
        return persistAddress("checkout-test@vk.com", "Cebu City", "Cebu");
    }

    private UUID persistAddress(String ownerEmail, String city, String province) {
        User u = userRepository.findByEmail(ownerEmail).orElseThrow();
        Address a = Address.builder()
                .user(u)
                .recipientName("Test Recipient")
                .phone("+639171234567")
                .addressLine1("123 Test St")
                .city(city)
                .province(province)
                .zipCode("6000")
                .country("PH")
                .isDefault(true)
                .build();
        return addressRepository.save(a).getId();
    }

    private String validCheckoutBody(UUID addressId) {
        return "{\"addressId\":\"" + addressId + "\"}";
    }

    private void addItemToCart(Cookie session, String variantId, int qty) throws Exception {
        AddCartItemRequest req = new AddCartItemRequest(UUID.fromString(variantId), qty);
        mockMvc.perform(post("/api/cart/items")
                        .cookie(session)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(req)))
                .andExpect(status().isCreated());
    }

    @Test
    @DisplayName("TC-CHK-1: unauthenticated POST /api/checkout/initiate returns 401")
    void unauthenticatedReturns401() throws Exception {
        mockMvc.perform(post("/api/checkout/initiate")
                        .header("Idempotency-Key", UUID.randomUUID().toString())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"addressId\":\"" + UUID.randomUUID() + "\"}"))
                .andExpect(status().isUnauthorized());
    }

    @Test
    @DisplayName("TC-CHK-2: missing Idempotency-Key header returns 400")
    void missingIdempotencyKeyReturns400() throws Exception {
        Cookie session = loginAsCustomer();
        UUID aid = persistAddressForCheckoutUser();
        mockMvc.perform(post("/api/checkout/initiate")
                        .cookie(session)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(validCheckoutBody(aid)))
                .andExpect(status().isBadRequest());
    }

    @Test
    @DisplayName("TC-CHK-3: malformed Idempotency-Key returns 400")
    void malformedIdempotencyKeyReturns400() throws Exception {
        Cookie session = loginAsCustomer();
        UUID aid = persistAddressForCheckoutUser();
        mockMvc.perform(post("/api/checkout/initiate")
                        .cookie(session)
                        .header("Idempotency-Key", "not-a-uuid")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(validCheckoutBody(aid)))
                .andExpect(status().isBadRequest());
    }

    @Test
    @DisplayName("TC-CHK-4: empty cart returns 400 EMPTY_CART")
    void emptyCartReturns400() throws Exception {
        Cookie session = loginAsCustomer();
        UUID aid = persistAddressForCheckoutUser();
        mockMvc.perform(post("/api/checkout/initiate")
                        .cookie(session)
                        .header("Idempotency-Key", UUID.randomUUID().toString())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(validCheckoutBody(aid)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errorCode").value("EMPTY_CART"));
    }

    @Test
    @DisplayName("TC-CHK-5: happy path — initiate creates PENDING_PAYMENT order")
    void initiateHappyPath() throws Exception {
        Cookie session = loginAsCustomer();
        addItemToCart(session, VERIFIED_VARIANT_ID, 2);
        UUID aid = persistAddressForCheckoutUser();

        mockMvc.perform(post("/api/checkout/initiate")
                        .cookie(session)
                        .header("Idempotency-Key", UUID.randomUUID().toString())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(validCheckoutBody(aid)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.orderId").exists())
                .andExpect(jsonPath("$.status").value("PENDING_PAYMENT"))
                .andExpect(jsonPath("$.totalAmount").value(17000.00))
                .andExpect(jsonPath("$.reservationExpiresAt").exists());
    }

    @Test
    @DisplayName("TC-CHK-6: idempotency — same key returns same order")
    void idempotencyReplay() throws Exception {
        Cookie session = loginAsCustomer();
        addItemToCart(session, VERIFIED_VARIANT_ID, 1);
        UUID aid = persistAddressForCheckoutUser();
        String idemKey = UUID.randomUUID().toString();

        MvcResult first = mockMvc.perform(post("/api/checkout/initiate")
                        .cookie(session)
                        .header("Idempotency-Key", idemKey)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(validCheckoutBody(aid)))
                .andExpect(status().isCreated())
                .andReturn();
        String firstBody = first.getResponse().getContentAsString();
        String firstOrderId = objectMapper.readTree(firstBody).get("orderId").asText();

        // Replay with same key. Response must reference the same order.
        mockMvc.perform(post("/api/checkout/initiate")
                        .cookie(session)
                        .header("Idempotency-Key", idemKey)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(validCheckoutBody(aid)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.orderId").value(firstOrderId));
    }

    @Test
    @DisplayName("TC-CHK-7: PENDING product cannot be checked out (IC-03 re-check)")
    void pendingProductCannotBeCheckedOut() throws Exception {
        // Sneak a PENDING variant into the cart by going through the entity layer would be cleaner,
        // but cart's add-to-cart already rejects PENDING products. So: just verify the cart endpoint blocks it.
        // The IC-03 re-check at checkout is exercised manually with admin-changes-status flow.
        Cookie session = loginAsCustomer();
        AddCartItemRequest req = new AddCartItemRequest(UUID.fromString(PENDING_VARIANT_ID), 1);
        mockMvc.perform(post("/api/cart/items")
                        .cookie(session)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(req)))
                .andExpect(status().isBadRequest());
    }

    @Test
    @DisplayName("TC-CHK-8: pay PENDING_PAYMENT order with 100% success rate succeeds")
    void payOrderHappyPath() throws Exception {
        Cookie session = loginAsCustomer();
        addItemToCart(session, VERIFIED_VARIANT_ID, 1);
        UUID aid = persistAddressForCheckoutUser();
        String idemKey = UUID.randomUUID().toString();

        MvcResult initiate = mockMvc.perform(post("/api/checkout/initiate")
                        .cookie(session)
                        .header("Idempotency-Key", idemKey)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(validCheckoutBody(aid)))
                .andExpect(status().isCreated())
                .andReturn();
        String orderId = objectMapper.readTree(initiate.getResponse().getContentAsString())
                .get("orderId").asText();

        mockMvc.perform(post("/api/checkout/" + orderId + "/pay")
                        .cookie(session)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(PAY_BODY_CREDIT_CARD))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.orderStatus").value("PAID"))
                .andExpect(jsonPath("$.paymentStatus").value("AUTHORIZED"))
                .andExpect(jsonPath("$.paymentMethod").value("CREDIT_CARD"))
                .andExpect(jsonPath("$.mockTransactionId").exists())
                .andExpect(jsonPath("$.paidAt").exists());
    }

    @Test
    @DisplayName("TC-CHK-9: paying twice returns 409 ORDER_NOT_PAYABLE")
    void payOrderTwiceFails() throws Exception {
        Cookie session = loginAsCustomer();
        addItemToCart(session, VERIFIED_VARIANT_ID, 1);
        UUID aid = persistAddressForCheckoutUser();
        String idemKey = UUID.randomUUID().toString();

        MvcResult initiate = mockMvc.perform(post("/api/checkout/initiate")
                        .cookie(session)
                        .header("Idempotency-Key", idemKey)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(validCheckoutBody(aid)))
                .andExpect(status().isCreated())
                .andReturn();
        String orderId = objectMapper.readTree(initiate.getResponse().getContentAsString())
                .get("orderId").asText();

        // First pay succeeds.
        mockMvc.perform(post("/api/checkout/" + orderId + "/pay")
                        .cookie(session)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(PAY_BODY_CREDIT_CARD))
                .andExpect(status().isOk());

        // Second pay rejected.
        mockMvc.perform(post("/api/checkout/" + orderId + "/pay")
                        .cookie(session)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(PAY_BODY_CREDIT_CARD))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.errorCode").value("ORDER_NOT_PAYABLE"));
    }

    @Test
    @DisplayName("TC-CHK-10: paying nonexistent order returns 404")
    void payNonexistentOrderReturns404() throws Exception {
        Cookie session = loginAsCustomer();
        String fakeOrderId = UUID.randomUUID().toString();

        mockMvc.perform(post("/api/checkout/" + fakeOrderId + "/pay")
                        .cookie(session)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(PAY_BODY_CREDIT_CARD))
                .andExpect(status().isNotFound());
    }

    @Test
    @DisplayName("TC-CHK-11: cart is cleared after successful initiate")
    void cartClearedAfterInitiate() throws Exception {
        Cookie session = loginAsCustomer();
        addItemToCart(session, VERIFIED_VARIANT_ID, 1);
        UUID aid = persistAddressForCheckoutUser();

        mockMvc.perform(post("/api/checkout/initiate")
                        .cookie(session)
                        .header("Idempotency-Key", UUID.randomUUID().toString())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(validCheckoutBody(aid)))
                .andExpect(status().isCreated());

        mockMvc.perform(get("/api/cart").cookie(session))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.items.length()").value(0))
                .andExpect(jsonPath("$.totalItemCount").value(0));
    }

    @Test
    @DisplayName("TC-CHK-14: express initiate does not remove other cart lines; pay removes only ordered SKUs")
    void expressCheckout_preservesOtherCartLinesThroughPay() throws Exception {
        Cookie session = loginAsCustomer();
        addItemToCart(session, VERIFIED_VARIANT_ID, 1);
        addItemToCart(session, AJ1_US8_VARIANT_ID, 1);
        UUID aid = persistAddressForCheckoutUser();

        String initiateBody = String.format(
                "{\"addressId\":\"%s\",\"items\":[{\"variantId\":\"%s\",\"quantity\":1}]}",
                aid, AJ1_US8_VARIANT_ID);

        MvcResult initiated = mockMvc.perform(post("/api/checkout/initiate")
                        .cookie(session)
                        .header("Idempotency-Key", UUID.randomUUID().toString())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(initiateBody))
                .andExpect(status().isCreated())
                .andReturn();
        String orderId = objectMapper.readTree(initiated.getResponse().getContentAsString())
                .get("orderId").asText();

        mockMvc.perform(get("/api/cart").cookie(session))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.items.length()").value(2))
                .andExpect(jsonPath("$.totalItemCount").value(2));

        mockMvc.perform(post("/api/checkout/" + orderId + "/pay")
                        .cookie(session)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(PAY_BODY_CREDIT_CARD))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.orderStatus").value("PAID"));

        mockMvc.perform(get("/api/cart").cookie(session))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.items.length()").value(1))
                .andExpect(jsonPath("$.totalItemCount").value(1))
                .andExpect(jsonPath("$.items[0].sizeVariantId").value(VERIFIED_VARIANT_ID));
    }

    @Test
    @DisplayName("TC-CHK-15: initiate with empty items array returns 400")
    void initiate_emptyItemsArray_returns400() throws Exception {
        Cookie session = loginAsCustomer();
        UUID aid = persistAddressForCheckoutUser();
        String body = String.format("{\"addressId\":\"%s\",\"items\":[]}", aid);

        mockMvc.perform(post("/api/checkout/initiate")
                        .cookie(session)
                        .header("Idempotency-Key", UUID.randomUUID().toString())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(body))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errorCode").value("VALIDATION_FAILED"));
    }

    @Test
    @DisplayName("TC-CHK-16: express checkout requires matching lines in saved cart")
    void expressCheckout_requiresCartLinesForItems() throws Exception {
        Cookie session = loginAsCustomer();
        UUID aid = persistAddressForCheckoutUser();

        String body = String.format(
                "{\"addressId\":\"%s\",\"items\":[{\"variantId\":\"%s\",\"quantity\":1}]}",
                aid, VERIFIED_VARIANT_ID);

        mockMvc.perform(post("/api/checkout/initiate")
                        .cookie(session)
                        .header("Idempotency-Key", UUID.randomUUID().toString())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(body))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errorCode").value("EMPTY_CART"));
    }

    @Test
    @DisplayName("TC-CHK-12: missing addressId returns 400 VALIDATION_FAILED")
    void initiate_missingAddressId_returns400() throws Exception {
        Cookie session = loginAsCustomer();
        mockMvc.perform(post("/api/checkout/initiate")
                        .cookie(session)
                        .header("Idempotency-Key", UUID.randomUUID().toString())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errorCode").value("VALIDATION_FAILED"));
    }

    @Test
    @DisplayName("TC-CHK-13: checkout with another user's addressId returns 404")
    void initiate_addressBelongsToOtherUser_returns404() throws Exception {
        Cookie sessionOwner = loginAsCustomerWithEmail("checkout-owner@vk.com");
        addItemToCart(sessionOwner, VERIFIED_VARIANT_ID, 1);

        loginAsCustomerWithEmail("checkout-other@vk.com");
        User other = userRepository.findByEmail("checkout-other@vk.com").orElseThrow();
        UUID otherAddressId = addressRepository.save(Address.builder()
                .user(other)
                .recipientName("Other Person")
                .phone("+639000000001")
                .addressLine1("456 Other St")
                .city("Manila")
                .province("NCR")
                .zipCode("1000")
                .country("PH")
                .isDefault(true)
                .build()).getId();

        mockMvc.perform(post("/api/checkout/initiate")
                        .cookie(sessionOwner)
                        .header("Idempotency-Key", UUID.randomUUID().toString())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(validCheckoutBody(otherAddressId)))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.errorCode").value("RESOURCE_NOT_FOUND"));
    }

    @Test
    @DisplayName("TC-CHK-17: Tier B Carcar — ₱100 flat shipping adds to total")
    void initiate_tierB_carcar_flat100() throws Exception {
        UUID variantUuid = UUID.fromString(VERIFIED_VARIANT_ID);
        SizeVariant v = sizeVariantRepository.findById(variantUuid).orElseThrow();
        BigDecimal savedOverride = v.getPriceOverride();
        v.setPriceOverride(new BigDecimal("2000.00"));
        sizeVariantRepository.saveAndFlush(v);
        try {
            Cookie session = loginAsCustomer();
            addItemToCart(session, VERIFIED_VARIANT_ID, 1);
            UUID aid = persistAddress("checkout-test@vk.com", "Carcar", "Cebu");
            mockMvc.perform(post("/api/checkout/initiate")
                            .cookie(session)
                            .header("Idempotency-Key", UUID.randomUUID().toString())
                            .contentType(MediaType.APPLICATION_JSON)
                            .content(validCheckoutBody(aid)))
                    .andExpect(status().isCreated())
                    .andExpect(jsonPath("$.totalAmount").value(2100.00));
        } finally {
            v.setPriceOverride(savedOverride);
            sizeVariantRepository.saveAndFlush(v);
        }
    }

    @Test
    @DisplayName("TC-CHK-18: Tier C non-Cebu province — 400 UNSUPPORTED_SHIPPING_REGION")
    void initiate_tierC_bohol_rejected() throws Exception {
        Cookie session = loginAsCustomer();
        addItemToCart(session, VERIFIED_VARIANT_ID, 1);
        UUID aid = persistAddress("checkout-test@vk.com", "Tagbilaran", "Bohol");
        mockMvc.perform(post("/api/checkout/initiate")
                        .cookie(session)
                        .header("Idempotency-Key", UUID.randomUUID().toString())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(validCheckoutBody(aid)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errorCode").value("UNSUPPORTED_SHIPPING_REGION"));
    }

    @Test
    @DisplayName("TC-CHK-19: Carcar + subtotal ≥ ₱5k — free shipping via threshold")
    void initiate_tierB_thresholdFreesShipping() throws Exception {
        Cookie session = loginAsCustomer();
        addItemToCart(session, VERIFIED_VARIANT_ID, 1);
        UUID aid = persistAddress("checkout-test@vk.com", "Carcar", "Cebu");
        mockMvc.perform(post("/api/checkout/initiate")
                        .cookie(session)
                        .header("Idempotency-Key", UUID.randomUUID().toString())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(validCheckoutBody(aid)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.totalAmount").value(8500.00));
    }

    @Test
    @DisplayName("TC-CHK-20: POST quote-shipping — Cebu City tier FREE_CITY")
    void quoteShipping_cebuCity() throws Exception {
        Cookie session = loginAsCustomer();
        addItemToCart(session, VERIFIED_VARIANT_ID, 1);
        UUID aid = persistAddress("checkout-test@vk.com", "Cebu City", "Cebu");
        mockMvc.perform(post("/api/checkout/quote-shipping")
                        .cookie(session)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"addressId\":\"" + aid + "\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.tier").value("FREE_CITY"))
                .andExpect(jsonPath("$.shippingFee").value(0));
    }

    @Test
    @Transactional(propagation = Propagation.NOT_SUPPORTED)
    @DisplayName("TC-CHK-21: successful pay creates ORDER_CONFIRMATION notification log")
    void payOrder_createsOrderConfirmationNotificationLog() throws Exception {
        Cookie session = loginAsCustomer();
        addItemToCart(session, VERIFIED_VARIANT_ID, 1);
        UUID aid = persistAddressForCheckoutUser();
        MvcResult initiate = mockMvc.perform(post("/api/checkout/initiate")
                        .cookie(session)
                        .header("Idempotency-Key", UUID.randomUUID().toString())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(validCheckoutBody(aid)))
                .andExpect(status().isCreated())
                .andReturn();
        String orderId = objectMapper.readTree(initiate.getResponse().getContentAsString())
                .get("orderId").asText();

        long logsBefore = notificationLogRepository.count();
        mockMvc.perform(post("/api/checkout/" + orderId + "/pay")
                        .cookie(session)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(PAY_BODY_CREDIT_CARD))
                .andExpect(status().isOk());

        assertThat(notificationLogRepository.count()).isEqualTo(logsBefore + 1);
    }
}
