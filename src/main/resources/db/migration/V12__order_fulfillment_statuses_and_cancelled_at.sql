-- Phase F13: post-payment fulfillment statuses + cancellation timestamp
ALTER TABLE orders
    DROP CONSTRAINT chk_orders_status;

ALTER TABLE orders
    ADD CONSTRAINT chk_orders_status CHECK (
        status IN (
            'PENDING_PAYMENT',
            'PAID',
            'FAILED',
            'EXPIRED',
            'PROCESSING',
            'SHIPPED',
            'DELIVERED',
            'CANCELLED'
        )
    );

ALTER TABLE orders
    ADD COLUMN cancelled_at DATETIME(3) NULL;
