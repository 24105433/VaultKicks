package com.vaultkicks.orders.dto;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;

import java.util.UUID;

public record CheckoutLineRequest(
        @NotNull UUID variantId,
        @Positive int quantity
) {}
