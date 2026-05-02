package com.vaultkicks.catalog.dto.admin;

import jakarta.validation.constraints.*;

import java.math.BigDecimal;

public record UpsertSizeVariantRequest(
    @NotBlank(message = "Size label is required")
    @Size(max = 20, message = "Size label must not exceed 20 characters")
    String sizeLabel,

    @NotNull(message = "Stock on hand is required")
    @Min(value = 0, message = "Stock on hand must be non-negative")
    Integer stockOnHand,

    @DecimalMin(value = "0.0", inclusive = true, message = "Price override must be non-negative")
    @Digits(integer = 8, fraction = 2)
    BigDecimal priceOverride  // optional — null means use product base price
) {}
