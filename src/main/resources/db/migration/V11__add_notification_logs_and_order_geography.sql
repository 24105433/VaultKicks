-- Phase F11: notification_logs + order shipping fields.

CREATE TABLE notification_logs (
    id              CHAR(36)     NOT NULL,
    user_id         CHAR(36)     NOT NULL,
    order_id        CHAR(36)     NULL,
    channel         VARCHAR(20)  NOT NULL,
    template_code   VARCHAR(40)  NOT NULL,
    recipient       VARCHAR(255) NOT NULL,
    subject         VARCHAR(255) NOT NULL,
    send_status     VARCHAR(20)  NOT NULL,
    attempt_count   INT          NOT NULL DEFAULT 0,
    last_error      TEXT         NULL,
    sent_at         DATETIME(6)  NULL,
    created_at      DATETIME(6)  NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    updated_at      DATETIME(6)  NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
    PRIMARY KEY (id),
    CONSTRAINT fk_notification_logs_user FOREIGN KEY (user_id) REFERENCES users (id),
    CONSTRAINT fk_notification_logs_order FOREIGN KEY (order_id) REFERENCES orders (id),
    INDEX idx_notification_logs_user (user_id),
    INDEX idx_notification_logs_order (order_id),
    INDEX idx_notification_logs_status (send_status)
);

-- Shipping fee + ship-to city snapshot for orders (deliverable 5).
-- Omit MySQL "AFTER column" so H2 (integration tests) accepts the migration.
ALTER TABLE orders ADD COLUMN shipping_fee DECIMAL(10, 2) NOT NULL DEFAULT 0.00;

ALTER TABLE orders ADD COLUMN subtotal_amount DECIMAL(10, 2) NOT NULL DEFAULT 0.00;

ALTER TABLE orders ADD COLUMN shipping_city VARCHAR(100) NOT NULL DEFAULT '';

-- Backfill existing rows: historical total treated as subtotal; shipping 0.
UPDATE orders SET subtotal_amount = total_amount WHERE subtotal_amount = 0.00;
