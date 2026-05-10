package com.vaultkicks.catalog.dto.admin;

import com.vaultkicks.common.enums.ProductCondition;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public record CreateProductRequest(
        @NotBlank(message = "Brand is required")
        @Size(max = 100, message = "Brand must not exceed 100 characters")
        String brand,

        @NotBlank(message = "Model is required")
        @Size(max = 150, message = "Model must not exceed 150 characters")
        String model,

        @Size(max = 5000, message = "Description must not exceed 5000 characters")
        String description,

        @NotNull(message = "Condition is required")
        ProductCondition condition,

        @NotNull(message = "First colorway is required")
        @Valid
        CreateColorwayInput firstColorway
) {
}
