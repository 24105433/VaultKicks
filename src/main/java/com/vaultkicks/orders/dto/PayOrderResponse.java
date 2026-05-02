package com.vaultkicks.orders.dto;

import com.vaultkicks.common.enums.OrderStatus;
import com.vaultkicks.common.enums.PaymentStatus;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.UUID;

public record PayOrderResponse(
        UUID orderId,
        OrderStatus orderStatus,
        PaymentStatus paymentStatus,
        String mockTransactionId,    // null on failure
        String errorCode,            // null on success, e.g. "MOCK_PAYMENT_DECLINED"
        BigDecimal amount,
        LocalDateTime paidAt          // null on failure
) {}
