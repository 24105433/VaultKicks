package com.vaultkicks.address.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record AddressRequest(
        @Size(max = 50, message = "Label must not exceed 50 characters")
        String label,

        @NotBlank(message = "Recipient name is required")
        @Size(max = 150)
        String recipientName,

        @NotBlank(message = "Phone is required")
        @Size(max = 30)
        String phone,

        @NotBlank(message = "Address line 1 is required")
        @Size(max = 200)
        String addressLine1,

        @Size(max = 200)
        String addressLine2,

        @NotBlank(message = "City is required")
        @Size(max = 100)
        String city,

        @NotBlank(message = "Province is required")
        @Size(max = 100)
        String province,

        @NotBlank(message = "ZIP code is required")
        @Size(max = 20)
        String zipCode,

        /** Optional. If true, this address becomes the new default (demoting any existing default). */
        Boolean makeDefault
) {}
