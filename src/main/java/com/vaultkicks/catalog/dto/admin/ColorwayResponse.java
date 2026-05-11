package com.vaultkicks.catalog.dto.admin;

import com.vaultkicks.catalog.entity.Colorway;

import java.math.BigDecimal;
import java.util.UUID;

public record ColorwayResponse(
        UUID id,
        String sku,
        String name,
        BigDecimal basePrice,
        boolean active
) {
    public static ColorwayResponse fromEntity(Colorway c) {
        return new ColorwayResponse(c.getId(), c.getSku(), c.getName(), c.getBasePrice(), c.isActive());
    }
}
