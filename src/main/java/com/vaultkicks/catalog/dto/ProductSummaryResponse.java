package com.vaultkicks.catalog.dto;

import com.vaultkicks.common.enums.ProductCondition;

import java.math.BigDecimal;
import java.util.UUID;

public record ProductSummaryResponse(
        UUID id,
        String sku,
        String brand,
        String model,
        String colorway,
        ProductCondition condition,
        BigDecimal basePrice,
        String primaryImageUrl,  // first image by sortOrder, or null
        boolean inStock          // any size variant has availableStock > 0
) {
}
