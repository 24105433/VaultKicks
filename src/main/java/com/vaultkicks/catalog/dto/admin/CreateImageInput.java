package com.vaultkicks.catalog.dto.admin;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

public record CreateImageInput(
        @NotBlank String imageUrl,
        @NotNull Integer sortOrder
) {
}
