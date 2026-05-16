package com.vaultkicks.orders.dto;

import jakarta.validation.constraints.NotNull;

import java.util.UUID;

public record QuoteShippingRequest(@NotNull UUID addressId) {}
