package com.vaultkicks.orders.dto;

import com.vaultkicks.common.enums.PaymentMethod;
import jakarta.validation.constraints.NotNull;

public record PayOrderRequest(
        @NotNull PaymentMethod paymentMethod
) {}
