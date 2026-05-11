package com.vaultkicks.catalog.dto.admin;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Size;

import java.math.BigDecimal;

public record UpdateColorwayInput(
        @Size(max = 150, message = "Name must not exceed 150 characters")
        String name,

        @DecimalMin(value = "0.01", message = "Base price must be at least 0.01")
        BigDecimal basePrice,

        Boolean active
) {
}
