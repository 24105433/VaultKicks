package com.vaultkicks.catalog.dto;

import com.vaultkicks.catalog.entity.Brand;

import java.util.UUID;

public record BrandResponse(UUID id, String name) {
    public static BrandResponse fromEntity(Brand brand) {
        return new BrandResponse(brand.getId(), brand.getName());
    }
}
