package com.vaultkicks.cart.dto;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;

public record UpdateCartItemRequest(
    @NotNull(message = "Quantity is required")
    @Min(value = 0, message = "Quantity must be non-negative (0 to remove)")
    @Max(value = 10, message = "Quantity cannot exceed 10 per item")
    Integer quantity
) {}
