package com.vaultkicks.cart.dto;

import com.vaultkicks.common.enums.ProductCondition;

import java.math.BigDecimal;
import java.util.List;
import java.util.UUID;

public record CartResponse(
    UUID id,
    List<CartItemResponse> items,
    int totalItemCount,
    BigDecimal totalPrice
) {

    public record CartItemResponse(
        UUID id,
        UUID sizeVariantId,
        UUID productId,
        String productSku,
        String productBrand,
        String productModel,
        String productColorway,
        ProductCondition productCondition,
        String sizeLabel,
        String primaryImageUrl,
        BigDecimal unitPrice,
        int quantity,
        BigDecimal lineTotal,
        int availableStock,
        boolean stillPurchasable
    ) {}
}
