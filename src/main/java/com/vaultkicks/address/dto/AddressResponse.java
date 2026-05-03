package com.vaultkicks.address.dto;

import java.time.LocalDateTime;
import java.util.UUID;

public record AddressResponse(
        UUID id,
        String label,
        String recipientName,
        String phone,
        String addressLine1,
        String addressLine2,
        String city,
        String province,
        String zipCode,
        String country,
        boolean isDefault,
        LocalDateTime createdAt
) {}
