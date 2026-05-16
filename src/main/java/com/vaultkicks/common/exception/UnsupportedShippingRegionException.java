package com.vaultkicks.common.exception;

/**
 * Checkout rejected: ship-to province is outside the supported Cebu-only operating area (FR-083).
 */
public class UnsupportedShippingRegionException extends BusinessException {

    public UnsupportedShippingRegionException() {
        super(
                "UNSUPPORTED_SHIPPING_REGION",
                "VaultKicks currently only ships within Cebu Province. Choose a different address or add one in your profile.");
    }
}
