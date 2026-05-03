package com.vaultkicks.orders.dto;

import jakarta.validation.constraints.NotNull;

import java.util.UUID;

public record InitiateCheckoutRequest(
        @NotNull(message = "Address ID is required")
        UUID addressId
) {}
