package com.vaultkicks.address.controller;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.vaultkicks.auth.entity.User;
import com.vaultkicks.auth.repository.UserRepository;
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
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
@Transactional
@DisplayName("Address book endpoints")
class AddressControllerIntegrationTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private PasswordEncoder passwordEncoder;

    private Cookie loginAs(String email) throws Exception {
        User customer = User.builder()
                .email(email)
                .passwordHash(passwordEncoder.encode("MyP@ssw0rd!"))
                .role(UserRole.CUSTOMER)
                .firstName("Addr")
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

    private String addrJson(String recipient, String phone, String line1, String city, String province, String zip,
                            String line2, String label, Boolean makeDefault) {
        try {
            return objectMapper.writeValueAsString(new java.util.LinkedHashMap<>() {{
                put("recipientName", recipient);
                put("phone", phone);
                put("addressLine1", line1);
                put("city", city);
                put("province", province);
                put("zipCode", zip);
                if (line2 != null) {
                    put("addressLine2", line2);
                }
                if (label != null) {
                    put("label", label);
                }
                if (makeDefault != null) {
                    put("makeDefault", makeDefault);
                }
            }});
        } catch (Exception e) {
            throw new RuntimeException(e);
        }
    }

    private String minimalAddr(String recipient) {
        return addrJson(recipient, "09170000000", "Line 1", "City", "Province", "1234", null, null, null);
    }

    @Test
    @DisplayName("TC-ADDR-1: list returns empty when user has no addresses")
    void listEmpty() throws Exception {
        Cookie session = loginAs("addr-empty@vk.com");
        mockMvc.perform(get("/api/addresses").cookie(session))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$").isArray())
                .andExpect(jsonPath("$.length()").value(0));
    }

    @Test
    @DisplayName("TC-ADDR-2: create first address — auto default, isDefault true")
    void createFirstIsDefault() throws Exception {
        Cookie session = loginAs("addr-first@vk.com");
        mockMvc.perform(post("/api/addresses")
                        .cookie(session)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(minimalAddr("Recipient One")))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.isDefault").value(true))
                .andExpect(jsonPath("$.recipientName").value("Recipient One"))
                .andExpect(jsonPath("$.country").value("PH"));
    }

    @Test
    @DisplayName("TC-ADDR-3: create second without makeDefault — first stays default")
    void createSecondWithoutFlag() throws Exception {
        Cookie session = loginAs("addr-second-nd@vk.com");
        mockMvc.perform(post("/api/addresses")
                        .cookie(session)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(minimalAddr("First")))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.isDefault").value(true));

        mockMvc.perform(post("/api/addresses")
                        .cookie(session)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(minimalAddr("Second")))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.isDefault").value(false));

        mockMvc.perform(get("/api/addresses").cookie(session))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(2))
                .andExpect(jsonPath("$[0].recipientName").value("First"))
                .andExpect(jsonPath("$[0].isDefault").value(true));
    }

    @Test
    @DisplayName("TC-ADDR-4: create second with makeDefault true — second default, first demoted")
    void createSecondWithMakeDefault() throws Exception {
        Cookie session = loginAs("addr-second-md@vk.com");
        mockMvc.perform(post("/api/addresses")
                        .cookie(session)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(minimalAddr("First")))
                .andExpect(status().isCreated());

        mockMvc.perform(post("/api/addresses")
                        .cookie(session)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(addrJson("Second", "09171111111", "L2", "C2", "P2", "2222", null, null, true)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.isDefault").value(true));

        mockMvc.perform(get("/api/addresses").cookie(session))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].recipientName").value("Second"))
                .andExpect(jsonPath("$[0].isDefault").value(true))
                .andExpect(jsonPath("$[1].recipientName").value("First"))
                .andExpect(jsonPath("$[1].isDefault").value(false));
    }

    @Test
    @DisplayName("TC-ADDR-5: list returns all addresses, default first")
    void listDefaultFirst() throws Exception {
        Cookie session = loginAs("addr-list-order@vk.com");
        mockMvc.perform(post("/api/addresses")
                        .cookie(session)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(minimalAddr("A")))
                .andExpect(status().isCreated());
        mockMvc.perform(post("/api/addresses")
                        .cookie(session)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(minimalAddr("B")))
                .andExpect(status().isCreated());

        mockMvc.perform(get("/api/addresses").cookie(session))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(2))
                .andExpect(jsonPath("$[0].recipientName").value("A"))
                .andExpect(jsonPath("$[0].isDefault").value(true))
                .andExpect(jsonPath("$[1].recipientName").value("B"));
    }

    @Test
    @DisplayName("TC-ADDR-6: update fields — default unchanged")
    void updateFieldsKeepsDefault() throws Exception {
        Cookie session = loginAs("addr-update-1@vk.com");
        MvcResult created = mockMvc.perform(post("/api/addresses")
                        .cookie(session)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(minimalAddr("Orig")))
                .andExpect(status().isCreated())
                .andReturn();
        String id = objectMapper.readTree(created.getResponse().getContentAsString()).get("id").asText();

        String body = addrJson("Renamed", "09990000000", "New Line 1", "NewCity", "NewProv", "9999", null, null, false);
        mockMvc.perform(put("/api/addresses/" + id)
                        .cookie(session)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(body))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.recipientName").value("Renamed"))
                .andExpect(jsonPath("$.isDefault").value(true));
    }

    @Test
    @DisplayName("TC-ADDR-7: update with makeDefault true — promotes, demotes other")
    void updateMakeDefault() throws Exception {
        Cookie session = loginAs("addr-update-md@vk.com");
        mockMvc.perform(post("/api/addresses")
                        .cookie(session)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(minimalAddr("Keep")))
                .andExpect(status().isCreated());
        MvcResult b = mockMvc.perform(post("/api/addresses")
                        .cookie(session)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(minimalAddr("Promote")))
                .andExpect(status().isCreated())
                .andReturn();
        String promoteId = objectMapper.readTree(b.getResponse().getContentAsString()).get("id").asText();

        mockMvc.perform(put("/api/addresses/" + promoteId)
                        .cookie(session)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(addrJson("Promote", "09172222222", "L", "C", "P", "3333", null, null, true)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.isDefault").value(true));

        mockMvc.perform(get("/api/addresses").cookie(session))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].recipientName").value("Promote"))
                .andExpect(jsonPath("$[0].isDefault").value(true))
                .andExpect(jsonPath("$[1].recipientName").value("Keep"))
                .andExpect(jsonPath("$[1].isDefault").value(false));
    }

    @Test
    @DisplayName("TC-ADDR-8: set-default endpoint demotes old, promotes new")
    void setDefaultEndpoint() throws Exception {
        Cookie session = loginAs("addr-setdef@vk.com");
        mockMvc.perform(post("/api/addresses")
                        .cookie(session)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(minimalAddr("One")))
                .andExpect(status().isCreated());
        MvcResult two = mockMvc.perform(post("/api/addresses")
                        .cookie(session)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(minimalAddr("Two")))
                .andExpect(status().isCreated())
                .andReturn();
        String twoId = objectMapper.readTree(two.getResponse().getContentAsString()).get("id").asText();

        mockMvc.perform(post("/api/addresses/" + twoId + "/set-default").cookie(session))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.recipientName").value("Two"))
                .andExpect(jsonPath("$.isDefault").value(true));

        mockMvc.perform(get("/api/addresses").cookie(session))
                .andExpect(jsonPath("$[0].recipientName").value("Two"))
                .andExpect(jsonPath("$[1].recipientName").value("One"))
                .andExpect(jsonPath("$[1].isDefault").value(false));
    }

    @Test
    @DisplayName("TC-ADDR-9: delete non-default — others unchanged")
    void deleteNonDefault() throws Exception {
        Cookie session = loginAs("addr-del-nd@vk.com");
        mockMvc.perform(post("/api/addresses")
                        .cookie(session)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(minimalAddr("Main")))
                .andExpect(status().isCreated());
        MvcResult extra = mockMvc.perform(post("/api/addresses")
                        .cookie(session)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(minimalAddr("Extra")))
                .andExpect(status().isCreated())
                .andReturn();
        String extraId = objectMapper.readTree(extra.getResponse().getContentAsString()).get("id").asText();

        mockMvc.perform(delete("/api/addresses/" + extraId).cookie(session))
                .andExpect(status().isNoContent());

        mockMvc.perform(get("/api/addresses").cookie(session))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(1))
                .andExpect(jsonPath("$[0].recipientName").value("Main"))
                .andExpect(jsonPath("$[0].isDefault").value(true));
    }

    @Test
    @DisplayName("TC-ADDR-10: delete default when others exist — newest remaining promoted")
    void deleteDefaultAutoPromote() throws Exception {
        Cookie session = loginAs("addr-del-def@vk.com");
        MvcResult a = mockMvc.perform(post("/api/addresses")
                        .cookie(session)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(minimalAddr("A")))
                .andExpect(status().isCreated())
                .andReturn();
        String aId = objectMapper.readTree(a.getResponse().getContentAsString()).get("id").asText();
        mockMvc.perform(post("/api/addresses")
                        .cookie(session)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(minimalAddr("B")))
                .andExpect(status().isCreated());
        mockMvc.perform(post("/api/addresses")
                        .cookie(session)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(minimalAddr("C")))
                .andExpect(status().isCreated());

        mockMvc.perform(delete("/api/addresses/" + aId).cookie(session))
                .andExpect(status().isNoContent());

        mockMvc.perform(get("/api/addresses").cookie(session))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(2))
                .andExpect(jsonPath("$[0].recipientName").value("C"))
                .andExpect(jsonPath("$[0].isDefault").value(true))
                .andExpect(jsonPath("$[1].recipientName").value("B"))
                .andExpect(jsonPath("$[1].isDefault").value(false));
    }

    @Test
    @DisplayName("TC-ADDR-11: delete only address — zero addresses remain")
    void deleteOnlyAddress() throws Exception {
        Cookie session = loginAs("addr-del-only@vk.com");
        MvcResult one = mockMvc.perform(post("/api/addresses")
                        .cookie(session)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(minimalAddr("Solo")))
                .andExpect(status().isCreated())
                .andReturn();
        String id = objectMapper.readTree(one.getResponse().getContentAsString()).get("id").asText();

        mockMvc.perform(delete("/api/addresses/" + id).cookie(session))
                .andExpect(status().isNoContent());

        mockMvc.perform(get("/api/addresses").cookie(session))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(0));
    }

    @Test
    @DisplayName("TC-ADDR-12: blank required field returns 400 VALIDATION_FAILED")
    void blankRequiredField() throws Exception {
        Cookie session = loginAs("addr-val@vk.com");
        String bad = "{\"recipientName\":\"\",\"phone\":\"1\",\"addressLine1\":\"L\",\"city\":\"C\",\"province\":\"P\",\"zipCode\":\"Z\"}";
        mockMvc.perform(post("/api/addresses")
                        .cookie(session)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(bad))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errorCode").value("VALIDATION_FAILED"));
    }

    @Test
    @DisplayName("TC-ADDR-13: update/delete other user's address returns 404")
    void crossUserReturns404() throws Exception {
        Cookie sessionA = loginAs("addr-cross-a@vk.com");
        MvcResult aAddr = mockMvc.perform(post("/api/addresses")
                        .cookie(sessionA)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(minimalAddr("Owner")))
                .andExpect(status().isCreated())
                .andReturn();
        String victimId = objectMapper.readTree(aAddr.getResponse().getContentAsString()).get("id").asText();

        Cookie sessionB = loginAs("addr-cross-b@vk.com");
        mockMvc.perform(put("/api/addresses/" + victimId)
                        .cookie(sessionB)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(minimalAddr("Hacker")))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.errorCode").value("RESOURCE_NOT_FOUND"));

        mockMvc.perform(delete("/api/addresses/" + victimId).cookie(sessionB))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.errorCode").value("RESOURCE_NOT_FOUND"));
    }

    @Test
    @DisplayName("TC-ADDR-14: unauthenticated GET /api/addresses returns 401")
    void unauthenticatedReturns401() throws Exception {
        mockMvc.perform(get("/api/addresses"))
                .andExpect(status().isUnauthorized());
    }
}
