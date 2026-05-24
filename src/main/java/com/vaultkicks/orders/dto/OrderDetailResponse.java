package com.vaultkicks.orders.dto;

import com.vaultkicks.common.enums.OrderStatus;
import com.vaultkicks.common.enums.PaymentMethod;
import com.vaultkicks.common.enums.PaymentStatus;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;

public record OrderDetailResponse(
        UUID id,
        OrderStatus status,
        BigDecimal subtotalAmount,
        BigDecimal shippingFee,
        BigDecimal totalAmount,
        String shippingAddress,
        LocalDateTime createdAt,
        LocalDateTime paidAt,
        LocalDateTime cancelledAt,
        List<OrderItemDetail> items,
        List<PaymentAttempt> payments
) {

    public record OrderItemDetail(
            UUID id,
            UUID sizeVariantId,
            UUID productId,
            String productSku,
            String productBrand,
            String productModel,
            String productColorway,
            String sizeLabel,
            String primaryImageUrl,
            int quantity,
            BigDecimal unitPriceAtPurchase,
            BigDecimal lineTotal
    ) {}

    public record PaymentAttempt(
            UUID id,
            PaymentStatus status,
            PaymentMethod paymentMethod,
            BigDecimal amount,
            String mockTransactionId,
            LocalDateTime capturedAt,
            LocalDateTime createdAt
    ) {}
}
