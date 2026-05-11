package com.vaultkicks.catalog.dto.admin;

import com.vaultkicks.common.enums.ProductCondition;
import jakarta.validation.constraints.Size;

public record UpdateProductRequest(
    @Size(max = 100, message = "Brand must not exceed 100 characters")
    String brand,

    @Size(max = 150, message = "Model must not exceed 150 characters")
    String model,

    @Size(max = 5000, message = "Description must not exceed 5000 characters")
    String description,

    ProductCondition condition
) {
}
