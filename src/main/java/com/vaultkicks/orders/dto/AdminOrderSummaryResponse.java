package com.vaultkicks.orders.dto;

import com.vaultkicks.common.enums.OrderStatus;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.UUID;

public record AdminOrderSummaryResponse(
        UUID id,
        OrderStatus status,
        BigDecimal totalAmount,
        int itemCount,
        LocalDateTime createdAt,
        LocalDateTime paidAt,
        UUID customerId,
        String customerEmail,
        String customerFirstName,
        String customerLastName,
        String customerPhoneNumber
) {}
