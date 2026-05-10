package com.vaultkicks.catalog.dto.admin;

import com.vaultkicks.catalog.dto.CreateVariantInput;
import com.vaultkicks.common.enums.ProductCondition;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;

import java.math.BigDecimal;
import java.util.List;

public record CreateProductRequest(
    @NotBlank(message = "SKU is required")
    @Size(max = 50, message = "SKU must not exceed 50 characters")
    String sku,

    @NotBlank(message = "Brand is required")
    @Size(max = 100, message = "Brand must not exceed 100 characters")
    String brand,

    @NotBlank(message = "Model is required")
    @Size(max = 150, message = "Model must not exceed 150 characters")
    String model,

    @Size(max = 150, message = "Colorway must not exceed 150 characters")
    String colorway,

    @Size(max = 5000, message = "Description must not exceed 5000 characters")
    String description,

    @NotNull(message = "Condition is required")
    ProductCondition condition,

    @NotNull(message = "Base price is required")
    @DecimalMin(value = "0.0", inclusive = true, message = "Base price must be non-negative")
    @Digits(integer = 8, fraction = 2, message = "Base price must have at most 8 integer digits and 2 decimals")
    BigDecimal basePrice,

    @NotEmpty(message = "At least one size variant is required")
    @Size(max = 17, message = "Cannot have more than 17 size variants")
    @Valid
    List<CreateVariantInput> variants
) {}
