package com.vaultkicks.catalog.dto.admin;

import jakarta.validation.constraints.Size;

public record VerifyProductRequest(
    @Size(max = 5000, message = "Notes must not exceed 5000 characters")
    String notes  // optional — admin can add review notes
) {}
