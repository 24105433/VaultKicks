package com.vaultkicks.orders.dto;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotNull;

import java.util.List;
import java.util.UUID;

public record InitiateCheckoutRequest(
        @NotNull(message = "Address ID is required")
        UUID addressId,
        /**
         * When non-null and non-empty, checkout uses only these lines (Buy Now / express).
         * The saved cart is not read and is not cleared. When null or omitted, the server uses
         * the cart and clears it after a successful initiate, as before.
         */
        List<@Valid CheckoutLineRequest> items
) {}
