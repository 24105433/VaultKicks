package com.vaultkicks.orders;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.vaultkicks.address.entity.Address;
import com.vaultkicks.address.repository.AddressRepository;
import com.vaultkicks.auth.entity.User;
import com.vaultkicks.auth.repository.UserRepository;
import com.vaultkicks.cart.dto.AddCartItemRequest;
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

import static org.hamcrest.Matchers.containsInAnyOrder;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/**
 * Integration tests for the admin-only orders endpoints (Phase F7c-backend).
 *
 * <p>Pattern mirrors {@code OrderControllerIntegrationTest} (real DB, V4/V6 seed)
 * and {@code AdminCatalogControllerIntegrationTest} (admin login flow).
 */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
@Transactional
@DisplayName("Admin order endpoints")
class AdminOrderControllerTest {

    private static final String VERIFIED_VARIANT_ID = "a1000001-1111-1111-1111-111111111102";

    @Autowired private MockMvc mockMvc;
    @Autowired private ObjectMapper objectMapper;
    @Autowired private UserRepository userRepository;
    @Autowired private OrderRepository orderRepository;
    @Autowired private AddressRepository addressRepository;
    @Autowired private PasswordEncoder passwordEncoder;

    // ---------- Helpers ----------

    private Cookie loginAsAdmin() throws Exception {
        return registerAndLogin("admin-orders@vk.com", UserRole.ADMIN, "Admin", "Tester");
    }

    private Cookie loginAsCustomer(String email) throws Exception {
        return registerAndLogin(email, UserRole.CUSTOMER, "Order", "Tester");
    }

    private Cookie registerAndLogin(String email, UserRole role, String firstName, String lastName)
            throws Exception {
        User user = User.builder()
                .email(email)
                .passwordHash(passwordEncoder.encode("MyP@ssw0rd!"))
                .role(role)
                .firstName(firstName)
                .lastName(lastName)
                .phoneNumber("+639170000000")
                .active(true)
                .build();
        try {
            Field idField = User.class.getSuperclass().getDeclaredField("id");
            idField.setAccessible(true);
            idField.set(user, UUID.randomUUID());
            Field createdAtField = User.class.getSuperclass().getDeclaredField("createdAt");
            createdAtField.setAccessible(true);
            createdAtField.set(user, LocalDateTime.now());
        } catch (Exception e) {
            throw new RuntimeException(e);
        }
        userRepository.save(user);

        MvcResult result = mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_FORM_URLENCODED)
                        .param("email", email)
                        .param("password", "MyP@ssw0rd!"))
                .andExpect(status().isOk())
                .andReturn();
        return result.getResponse().getCookie("JSESSIONID");
    }

    private String createOrderForUser(Cookie session, String userEmail) throws Exception {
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

    private void markOrderPaid(String orderId) {
        Order order = orderRepository.findById(UUID.fromString(orderId)).orElseThrow();
        order.setStatus(OrderStatus.PAID);
        order.setPaidAt(LocalDateTime.now());
        orderRepository.save(order);
    }

    // ---------- Tests ----------

    @Test
    @DisplayName("list returns all orders across users when no filters")
    void listAllOrders_returnsAllOrdersAcrossUsers_whenNoFilters() throws Exception {
        Cookie sessionA = loginAsCustomer("admin-list-a@vk.com");
        String orderA = createOrderForUser(sessionA, "admin-list-a@vk.com");

        Cookie sessionB = loginAsCustomer("admin-list-b@vk.com");
        String orderB = createOrderForUser(sessionB, "admin-list-b@vk.com");

        Cookie admin = loginAsAdmin();

        mockMvc.perform(get("/api/admin/orders").cookie(admin))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalElements").value(2))
                .andExpect(jsonPath("$.content[*].id",
                        containsInAnyOrder(orderA, orderB)));
    }

    @Test
    @DisplayName("list filters by status when status provided")
    void listAllOrders_filtersByStatus_whenStatusProvided() throws Exception {
        Cookie sessionA = loginAsCustomer("admin-status-paid@vk.com");
        String paidOrder = createOrderForUser(sessionA, "admin-status-paid@vk.com");
        markOrderPaid(paidOrder);

        Cookie sessionB = loginAsCustomer("admin-status-pending@vk.com");
        createOrderForUser(sessionB, "admin-status-pending@vk.com");

        Cookie admin = loginAsAdmin();

        mockMvc.perform(get("/api/admin/orders").param("status", "PAID").cookie(admin))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalElements").value(1))
                .andExpect(jsonPath("$.content[0].id").value(paidOrder))
                .andExpect(jsonPath("$.content[0].status").value("PAID"));
    }

    @Test
    @DisplayName("list filters by email substring (case-insensitive)")
    void listAllOrders_filtersByEmail_whenEmailProvided() throws Exception {
        Cookie session1 = loginAsCustomer("email1@x.com");
        String order1 = createOrderForUser(session1, "email1@x.com");

        Cookie session2 = loginAsCustomer("email2@x.com");
        createOrderForUser(session2, "email2@x.com");

        Cookie admin = loginAsAdmin();

        mockMvc.perform(get("/api/admin/orders").param("email", "EMAIL1").cookie(admin))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalElements").value(1))
                .andExpect(jsonPath("$.content[0].id").value(order1))
                .andExpect(jsonPath("$.content[0].customerEmail").value("email1@x.com"));
    }

    @Test
    @DisplayName("list filters by orderIdPrefix (case-insensitive)")
    void listAllOrders_filtersByOrderIdPrefix_whenPrefixProvided() throws Exception {
        Cookie session = loginAsCustomer("admin-prefix@vk.com");
        String orderId = createOrderForUser(session, "admin-prefix@vk.com");

        Cookie admin = loginAsAdmin();

        // Use first 8 chars of the lowercase UUID, then upper-case to confirm
        // case-insensitive matching.
        String prefix = orderId.substring(0, 8).toUpperCase();

        mockMvc.perform(get("/api/admin/orders").param("orderIdPrefix", prefix).cookie(admin))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalElements").value(1))
                .andExpect(jsonPath("$.content[0].id").value(orderId));
    }

    @Test
    @DisplayName("list returns 403 for non-admin (customer)")
    void listAllOrders_returnsForbidden_whenCustomerCalls() throws Exception {
        Cookie customer = loginAsCustomer("admin-rbac@vk.com");

        mockMvc.perform(get("/api/admin/orders").cookie(customer))
                .andExpect(status().isForbidden());
    }

    @Test
    @DisplayName("getAnyOrder returns another user's order to admin (no ownership check)")
    void getAnyOrder_returnsOrder_whenAdminCallsAcrossUsers() throws Exception {
        Cookie customer = loginAsCustomer("admin-detail-other@vk.com");
        String orderId = createOrderForUser(customer, "admin-detail-other@vk.com");

        Cookie admin = loginAsAdmin();

        mockMvc.perform(get("/api/admin/orders/" + orderId).cookie(admin))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id").value(orderId))
                .andExpect(jsonPath("$.items").isArray())
                .andExpect(jsonPath("$.items.length()").value(1))
                .andExpect(jsonPath("$.items[0].sizeLabel").value("US 9"));
    }

    @Test
    @DisplayName("getAnyOrder returns 404 when order does not exist")
    void getAnyOrder_returns404_whenOrderDoesNotExist() throws Exception {
        Cookie admin = loginAsAdmin();

        mockMvc.perform(get("/api/admin/orders/" + UUID.randomUUID()).cookie(admin))
                .andExpect(status().isNotFound());
    }
}
