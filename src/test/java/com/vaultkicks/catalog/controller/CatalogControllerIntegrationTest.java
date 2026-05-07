package com.vaultkicks.catalog.controller;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
@DisplayName("Public catalog endpoints")
class CatalogControllerIntegrationTest {

    @Autowired
    private MockMvc mockMvc;

    @Test
    @DisplayName("TC-CAT-1: GET /api/catalog/products returns 200 without auth (public)")
    void listPublicNoAuthRequired() throws Exception {
        mockMvc.perform(get("/api/catalog/products"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content").isArray());
    }

    @Test
    @DisplayName("TC-CAT-2: only AUTHENTIC_VERIFIED products in public listing (IC-03)")
    void listOnlyShowsVerifiedProducts() throws Exception {
        // V4 seed has 3 AUTHENTIC_VERIFIED + 1 PENDING. Public must see exactly 3.
        mockMvc.perform(get("/api/catalog/products"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content.length()").value(3));
    }

    @Test
    @DisplayName("TC-CAT-3: PENDING product returns 404 on public detail (IC-03)")
    void pendingProductHiddenFromPublic() throws Exception {
        // The PENDING Dunk Panda from V4 seed
        mockMvc.perform(get("/api/catalog/products/44444444-4444-4444-4444-444444444444"))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.errorCode").value("RESOURCE_NOT_FOUND"));
    }

    @Test
    @DisplayName("TC-CAT-4: AUTHENTIC_VERIFIED product detail returns full info")
    void verifiedProductDetailReturns200() throws Exception {
        mockMvc.perform(get("/api/catalog/products/11111111-1111-1111-1111-111111111111"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.brand").value("Nike"))
                .andExpect(jsonPath("$.model").value("Air Jordan 1 Retro High"))
                .andExpect(jsonPath("$.sizeVariants").isArray())
                .andExpect(jsonPath("$.sizeVariants.length()").value(3));  // US 8, 9, 10
    }

    @Test
    @DisplayName("TC-CAT-5: search filters by brand")
    void searchByBrand() throws Exception {
        mockMvc.perform(get("/api/catalog/products").param("q", "Nike"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content.length()").value(1));  // only the verified Nike (Dunk is PENDING)
    }

    @Test
    @DisplayName("TC-CAT-6: response NEVER includes verification_status or stock internals")
    void responseDoesNotLeakInternals() throws Exception {
        mockMvc.perform(get("/api/catalog/products/11111111-1111-1111-1111-111111111111"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.verificationStatus").doesNotExist())
                .andExpect(jsonPath("$.active").doesNotExist())
                .andExpect(jsonPath("$.sizeVariants[0].stockOnHand").doesNotExist())
                .andExpect(jsonPath("$.sizeVariants[0].committedQty").doesNotExist());
    }

    @Test
    @DisplayName("TC-CAT-7: listProducts filters by brand when brand is provided")
    void listProductsFiltersByBrandWhenBrandProvided() throws Exception {
        mockMvc.perform(get("/api/catalog/products").param("brand", "Nike"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content.length()").value(1))
                .andExpect(jsonPath("$.content[0].brand").value("Nike"));
    }
}
