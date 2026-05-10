package com.vaultkicks.catalog.dto.admin;

import com.vaultkicks.catalog.dto.CreateVariantInput;
import jakarta.validation.Valid;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.math.BigDecimal;
import java.util.List;

public record CreateColorwayInput(
        @NotBlank(message = "SKU is required")
        @Size(max = 50, message = "SKU must not exceed 50 characters")
        String sku,

        @NotBlank(message = "Colorway name is required")
        @Size(max = 150, message = "Name must not exceed 150 characters")
        String name,

        @NotNull(message = "Base price is required")
        @DecimalMin(value = "0.01", message = "Base price must be at least 0.01")
        BigDecimal basePrice,

        @NotEmpty(message = "At least one size variant is required")
        @Size(max = 17, message = "Cannot have more than 17 size variants")
        @Valid
        List<CreateVariantInput> variants,

        @Valid
        List<CreateImageInput> images
) {
}
