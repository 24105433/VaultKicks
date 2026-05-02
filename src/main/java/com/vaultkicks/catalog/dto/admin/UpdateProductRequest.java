package com.vaultkicks.catalog.dto.admin;

import com.vaultkicks.common.enums.ProductCondition;
import jakarta.validation.constraints.*;

import java.math.BigDecimal;

public record UpdateProductRequest(
    @Size(max = 100, message = "Brand must not exceed 100 characters")
    String brand,

    @Size(max = 150, message = "Model must not exceed 150 characters")
    String model,

    @Size(max = 150, message = "Colorway must not exceed 150 characters")
    String colorway,

    @Size(max = 5000, message = "Description must not exceed 5000 characters")
    String description,

    ProductCondition condition,

    @DecimalMin(value = "0.0", inclusive = true, message = "Base price must be non-negative")
    @Digits(integer = 8, fraction = 2, message = "Base price must have at most 8 integer digits and 2 decimals")
    BigDecimal basePrice
) {}
