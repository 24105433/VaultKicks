package com.vaultkicks.common.enums;

public enum VerificationStatus {
    PENDING,
    AUTHENTIC_VERIFIED,
    REJECTED;

    public boolean isPurchasable() {
        return this == AUTHENTIC_VERIFIED;
    }
}
