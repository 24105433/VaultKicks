package com.vaultkicks.catalog.controller;

import com.vaultkicks.catalog.dto.admin.*;
import com.vaultkicks.catalog.service.AdminCatalogService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.UUID;

@RestController
@RequestMapping("/api/admin/products")
@RequiredArgsConstructor
public class AdminCatalogController {

    private final AdminCatalogService adminCatalogService;

    @PostMapping
    public ResponseEntity<AdminProductResponse> create(@Valid @RequestBody CreateProductRequest request) {
        AdminProductResponse response = adminCatalogService.createProduct(request);
        return ResponseEntity.status(HttpStatus.CREATED).body(response);
    }

    @GetMapping
    public ResponseEntity<Page<AdminProductResponse>> list(@PageableDefault(size = 20) Pageable pageable) {
        return ResponseEntity.ok(adminCatalogService.listAllProducts(pageable));
    }

    @GetMapping("/{id}")
    public ResponseEntity<AdminProductResponse> get(@PathVariable UUID id) {
        return ResponseEntity.ok(adminCatalogService.getProduct(id));
    }

    @PutMapping("/{id}")
    public ResponseEntity<AdminProductResponse> update(
            @PathVariable UUID id,
            @Valid @RequestBody UpdateProductRequest request) {
        return ResponseEntity.ok(adminCatalogService.updateProduct(id, request));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deactivate(@PathVariable UUID id) {
        adminCatalogService.deactivateProduct(id);
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/{id}/verify")
    public ResponseEntity<AdminProductResponse> verify(
            @PathVariable UUID id,
            @Valid @RequestBody VerifyProductRequest request,
            Authentication authentication) {
        return ResponseEntity.ok(adminCatalogService.verifyProduct(id, request, authentication.getName()));
    }

    @PostMapping("/{id}/reject")
    public ResponseEntity<AdminProductResponse> reject(
            @PathVariable UUID id,
            @Valid @RequestBody RejectProductRequest request,
            Authentication authentication) {
        return ResponseEntity.ok(adminCatalogService.rejectProduct(id, request, authentication.getName()));
    }

    @PostMapping("/{id}/size-variants")
    public ResponseEntity<AdminProductResponse> upsertSizeVariant(
            @PathVariable UUID id,
            @Valid @RequestBody UpsertSizeVariantRequest request) {
        return ResponseEntity.ok(adminCatalogService.upsertSizeVariant(id, request));
    }

    @DeleteMapping("/{id}/size-variants/{variantId}")
    public ResponseEntity<AdminProductResponse> deactivateSizeVariant(
            @PathVariable UUID id,
            @PathVariable UUID variantId) {
        return ResponseEntity.ok(adminCatalogService.deactivateSizeVariant(id, variantId));
    }

    @PostMapping("/{id}/images")
    public ResponseEntity<AdminProductResponse> addImage(
            @PathVariable UUID id,
            @Valid @RequestBody CreateImageRequest request) {
        return ResponseEntity.ok(adminCatalogService.addImage(id, request));
    }

    @DeleteMapping("/{id}/images/{imageId}")
    public ResponseEntity<AdminProductResponse> removeImage(
            @PathVariable UUID id,
            @PathVariable UUID imageId) {
        return ResponseEntity.ok(adminCatalogService.removeImage(id, imageId));
    }
}
