package com.vaultkicks.controller.dto;

import jakarta.validation.constraints.NotNull;

import java.util.UUID;

/**
 * Customer payload for DFD Level 0 Customer → System “Order Details” / checkout start (US-016).
 */
public class CheckoutStartRequest {

    @NotNull
    private UUID userId;

    @NotNull
    private UUID addressId;

    public UUID getUserId() {
        return userId;
    }

    public void setUserId(UUID userId) {
        this.userId = userId;
    }

    public UUID getAddressId() {
        return addressId;
    }

    public void setAddressId(UUID addressId) {
        this.addressId = addressId;
    }
}
