package com.vaultkicks.catalog.dto.admin;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record RejectProductRequest(
    @NotBlank(message = "Rejection reason is required")
    @Size(max = 5000, message = "Notes must not exceed 5000 characters")
    String notes  // mandatory for rejections — explains why
) {}
