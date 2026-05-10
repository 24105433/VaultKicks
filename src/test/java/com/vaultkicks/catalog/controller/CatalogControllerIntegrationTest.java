package com.vaultkicks.catalog.controller;

import com.vaultkicks.catalog.entity.Colorway;
import com.vaultkicks.catalog.repository.ProductRepository;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.UUID;

import static org.hamcrest.Matchers.hasItem;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
@Transactional
@DisplayName("Public catalog endpoints")
class CatalogControllerIntegrationTest {

    private static final UUID AJ1_PRODUCT_ID =
            UUID.fromString("11111111-1111-1111-1111-111111111111");

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ProductRepository productRepository;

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

    @Test
    @DisplayName("TC-CAT-8: minPrice filters out products below the threshold")
    void getProductsFiltersByMinPrice() throws Exception {
        // Visible verified seed: AJ1 ₱8500 (Nike), Yeezy ₱12000 (Adidas), NB 990v5 ₱7200 (New Balance).
        // minPrice=8000 should keep AJ1 + Yeezy and exclude NB 990v5. (Dunk Panda ₱6800 is PENDING, always hidden.)
        mockMvc.perform(get("/api/catalog/products").param("minPrice", "8000"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content.length()").value(2))
                .andExpect(jsonPath("$.content[?(@.sku == 'NB-990V5')]").isEmpty())
                .andExpect(jsonPath("$.content[?(@.sku == 'NK-DUNK-PND')]").isEmpty());
    }

    @Test
    @DisplayName("TC-CAT-9: maxPrice filters out products above the threshold")
    void getProductsFiltersByMaxPrice() throws Exception {
        // maxPrice=8000 should drop AJ1 (8500) and Yeezy (12000); only NB 990v5 (7200) remains.
        mockMvc.perform(get("/api/catalog/products").param("maxPrice", "8000"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content.length()").value(1))
                .andExpect(jsonPath("$.content[0].brand").value("New Balance"))
                .andExpect(jsonPath("$.content[0].sku").value("NB-990V5"));
    }

    @Test
    @DisplayName("TC-CAT-10: sort=basePrice,asc orders products by price ascending")
    void getProductsSortByPriceAscending() throws Exception {
        // Visible verified products by basePrice ascending: NB 990v5 (7200) → AJ1 (8500) → Yeezy (12000).
        mockMvc.perform(get("/api/catalog/products").param("sort", "basePrice,asc"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content.length()").value(3))
                .andExpect(jsonPath("$.content[0].sku").value("NB-990V5"))
                .andExpect(jsonPath("$.content[1].sku").value("NK-AJ1-RB"))
                .andExpect(jsonPath("$.content[2].sku").value("AD-YZY-350"));
    }

    @Test
    @DisplayName("TC-CAT-11: one catalog row per product when multiple colorways exist")
    void listPublic_oneEntryPerProduct_withTwoColorways() throws Exception {
        var product = productRepository.findWithDetailsById(AJ1_PRODUCT_ID).orElseThrow();
        Colorway second = Colorway.builder()
                .product(product)
                .sku("NK-AJ1-EXTRA-CW")
                .name("Shadow")
                .basePrice(new BigDecimal("8800.00"))
                .active(true)
                .build();
        product.getColorways().add(second);
        productRepository.save(product);

        mockMvc.perform(get("/api/catalog/products"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content.length()").value(3));
    }

    @Test
    @DisplayName("TC-CAT-12: search q matches colorway name")
    void search_matches_colorway_name() throws Exception {
        var product = productRepository.findWithDetailsById(AJ1_PRODUCT_ID).orElseThrow();
        Colorway bred = Colorway.builder()
                .product(product)
                .sku("NK-AJ1-BRED-SEARCH")
                .name("Bred")
                .basePrice(new BigDecimal("9000.00"))
                .active(true)
                .build();
        product.getColorways().add(bred);
        productRepository.save(product);

        mockMvc.perform(get("/api/catalog/products").param("q", "Bred"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content[*].id", hasItem("11111111-1111-1111-1111-111111111111")));
    }
}
