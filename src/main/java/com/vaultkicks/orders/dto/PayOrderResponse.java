package com.vaultkicks.orders.dto;

import com.vaultkicks.common.enums.OrderStatus;
import com.vaultkicks.common.enums.PaymentMethod;
import com.vaultkicks.common.enums.PaymentStatus;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.UUID;

public record PayOrderResponse(
        UUID orderId,
        OrderStatus orderStatus,
        PaymentStatus paymentStatus,
        PaymentMethod paymentMethod,
        String mockTransactionId,
        String errorCode,
        BigDecimal amount,
        LocalDateTime paidAt
) {}
