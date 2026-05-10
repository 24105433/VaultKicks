package com.vaultkicks.catalog.dto;

import com.vaultkicks.common.enums.ProductCondition;

import java.math.BigDecimal;
import java.util.List;
import java.util.UUID;

public record ProductDetailResponse(
        UUID id,
        String sku,
        String brand,
        String model,
        String colorway,
        String description,
        ProductCondition condition,
        BigDecimal basePrice,
        List<String> imageUrls,
        List<SizeVariantResponse> sizeVariants,
        List<ColorwayDetail> colorways
) {

    public record ColorwayDetail(
            UUID id,
            String sku,
            String name,
            BigDecimal basePrice,
            List<String> imageUrls,
            List<SizeVariantResponse> sizeVariants
    ) {
    }

    public record SizeVariantResponse(
            UUID id,
            String sizeLabel,
            int availableStock,
            BigDecimal effectivePrice
    ) {
    }
}
