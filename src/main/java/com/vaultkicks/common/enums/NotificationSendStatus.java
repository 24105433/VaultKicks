package com.vaultkicks.common.enums;

/**
 * Persisted on {@code notification_logs.send_status}. {@link #RETRYING} is reserved for future use (F11 does not retry).
 */
public enum NotificationSendStatus {
    PENDING,
    SENT,
    FAILED,
    RETRYING
}
