package com.vaultkicks.catalog.dto;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;

import java.math.BigDecimal;

public record CreateVariantInput(
        @NotBlank
        @Pattern(regexp = "^US (6|6\\.5|7|7\\.5|8|8\\.5|9|9\\.5|10|10\\.5|11|11\\.5|12|12\\.5|13|13\\.5|14)$",
                message = "Size label must be US 6 through US 14 in 0.5 increments")
        String sizeLabel,

        @NotNull
        @Min(value = 0, message = "Stock on hand cannot be negative")
        Integer stockOnHand,

        BigDecimal priceOverride
) {}
