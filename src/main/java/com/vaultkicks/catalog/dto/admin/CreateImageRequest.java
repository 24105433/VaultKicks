package com.vaultkicks.catalog.dto.admin;

import jakarta.validation.constraints.*;

public record CreateImageRequest(
    @NotBlank(message = "Image URL is required")
    @Size(max = 500, message = "Image URL must not exceed 500 characters")
    @Pattern(regexp = "^https?://.*", message = "Image URL must start with http:// or https://")
    String imageUrl,

    @Min(value = 0, message = "Sort order must be non-negative")
    Integer sortOrder  // optional — defaults to current image count
) {}
