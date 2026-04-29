package com.vaultkicks.model.enums;

/** FR-041 order lifecycle. */
public enum OrderStatus {
    PENDING_PAYMENT,
    PAID,
    PACKED,
    SHIPPED,
    DELIVERED,
    CANCELLED
}
