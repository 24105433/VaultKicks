package com.vaultkicks.catalog.dto.admin;

import com.vaultkicks.common.enums.ProductCondition;
import com.vaultkicks.common.enums.VerificationStatus;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;

public record AdminProductResponse(
        UUID id,
        String brand,
        String model,
        String description,
        ProductCondition condition,
        VerificationStatus verificationStatus,
        boolean active,
        LocalDateTime createdAt,
        LocalDateTime updatedAt,
        List<AdminColorwayDetail> colorways,
        String sku,
        String colorway,
        BigDecimal basePrice,
        List<AdminSizeVariantResponse> sizeVariants,
        List<AdminImageResponse> images
) {

    public record AdminColorwayDetail(
            UUID id,
            String sku,
            String name,
            BigDecimal basePrice,
            boolean active,
            List<AdminSizeVariantResponse> sizeVariants,
            List<AdminImageResponse> images
    ) {
    }

    public record AdminSizeVariantResponse(
            UUID id,
            String sizeLabel,
            int stockOnHand,
            int committedQty,
            int availableStock,
            BigDecimal priceOverride,
            BigDecimal effectivePrice,
            boolean active
    ) {
    }

    public record AdminImageResponse(
            UUID id,
            String imageUrl,
            int sortOrder
    ) {
    }
}
