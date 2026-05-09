package com.vaultkicks.catalog.controller;

import com.vaultkicks.catalog.dto.ProductDetailResponse;
import com.vaultkicks.catalog.dto.ProductSummaryResponse;
import com.vaultkicks.catalog.service.CatalogService;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.math.BigDecimal;
import java.util.UUID;

@RestController
@RequestMapping("/api/catalog")
@RequiredArgsConstructor
public class CatalogController {

    private final CatalogService catalogService;

    /**
     * Public listing of verified products. No authentication required.
     */
    @GetMapping("/products")
    public ResponseEntity<Page<ProductSummaryResponse>> list(
            @RequestParam(value = "q", required = false) String query,
            @RequestParam(value = "brand", required = false) String brand,
            @RequestParam(value = "minPrice", required = false) BigDecimal minPrice,
            @RequestParam(value = "maxPrice", required = false) BigDecimal maxPrice,
            @PageableDefault(size = 20, sort = "updatedAt", direction = Sort.Direction.DESC) Pageable pageable) {
        Page<ProductSummaryResponse> page = catalogService.listProducts(
                pageable, query, brand, minPrice, maxPrice);
        return ResponseEntity.ok(page);
    }

    /**
     * Public product detail. Returns 404 for non-verified products (IC-03).
     */
    @GetMapping("/products/{id}")
    public ResponseEntity<ProductDetailResponse> getById(@PathVariable UUID id) {
        return ResponseEntity.ok(catalogService.getPublicById(id));
    }
}
