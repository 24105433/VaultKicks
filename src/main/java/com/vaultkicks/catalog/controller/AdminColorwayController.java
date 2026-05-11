package com.vaultkicks.catalog.controller;

import com.vaultkicks.catalog.dto.admin.AdminProductResponse;
import com.vaultkicks.catalog.dto.admin.ColorwayResponse;
import com.vaultkicks.catalog.dto.admin.CreateColorwayInput;
import com.vaultkicks.catalog.dto.admin.CreateImageRequest;
import com.vaultkicks.catalog.dto.admin.UpdateColorwayInput;
import com.vaultkicks.catalog.dto.admin.UpsertSizeVariantRequest;
import com.vaultkicks.catalog.service.AdminCatalogService;
import com.vaultkicks.catalog.service.ColorwayService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/admin/products/{productId}/colorways")
@RequiredArgsConstructor
public class AdminColorwayController {

    private final ColorwayService colorwayService;
    private final AdminCatalogService adminCatalogService;

    @GetMapping
    public ResponseEntity<List<ColorwayResponse>> list(@PathVariable UUID productId) {
        return ResponseEntity.ok(colorwayService.listForProduct(productId));
    }

    @PostMapping
    public ResponseEntity<ColorwayResponse> create(
            @PathVariable UUID productId,
            @Valid @RequestBody CreateColorwayInput input) {
        ColorwayResponse created = colorwayService.create(productId, input);
        return ResponseEntity.status(HttpStatus.CREATED).body(created);
    }

    @PatchMapping("/{colorwayId}")
    public ResponseEntity<ColorwayResponse> update(
            @PathVariable UUID productId,
            @PathVariable UUID colorwayId,
            @Valid @RequestBody UpdateColorwayInput input) {
        return ResponseEntity.ok(colorwayService.update(productId, colorwayId, input));
    }

    @PostMapping("/{colorwayId}/variants")
    public ResponseEntity<AdminProductResponse> upsertSizeVariant(
            @PathVariable UUID productId,
            @PathVariable UUID colorwayId,
            @Valid @RequestBody UpsertSizeVariantRequest request) {
        return ResponseEntity.ok(adminCatalogService.upsertSizeVariant(productId, colorwayId, request));
    }

    @DeleteMapping("/{colorwayId}/variants/{variantId}")
    public ResponseEntity<AdminProductResponse> deactivateSizeVariant(
            @PathVariable UUID productId,
            @PathVariable UUID colorwayId,
            @PathVariable UUID variantId) {
        return ResponseEntity.ok(adminCatalogService.deactivateSizeVariant(productId, colorwayId, variantId));
    }

    @PostMapping("/{colorwayId}/images")
    public ResponseEntity<AdminProductResponse> addImage(
            @PathVariable UUID productId,
            @PathVariable UUID colorwayId,
            @Valid @RequestBody CreateImageRequest request) {
        return ResponseEntity.ok(adminCatalogService.addImage(productId, colorwayId, request));
    }

    @DeleteMapping("/{colorwayId}/images/{imageId}")
    public ResponseEntity<AdminProductResponse> removeImage(
            @PathVariable UUID productId,
            @PathVariable UUID colorwayId,
            @PathVariable UUID imageId) {
        return ResponseEntity.ok(adminCatalogService.removeImage(productId, colorwayId, imageId));
    }
}
