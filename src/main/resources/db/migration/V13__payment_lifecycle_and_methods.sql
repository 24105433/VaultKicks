-- Phase F14: payment lifecycle (AUTHORIZED, CANCELLED) + payment methods + capture timestamp

ALTER TABLE payments DROP CONSTRAINT chk_payments_status;

ALTER TABLE payments
    ADD CONSTRAINT chk_payments_status
    CHECK (status IN ('PENDING', 'AUTHORIZED', 'SUCCEEDED', 'FAILED', 'CANCELLED'));

ALTER TABLE payments ADD COLUMN payment_method VARCHAR(20) NULL;
ALTER TABLE payments ADD COLUMN captured_at DATETIME(3) NULL;

ALTER TABLE payments
    ADD CONSTRAINT chk_payment_method
    CHECK (payment_method IS NULL OR payment_method IN ('CREDIT_CARD','PAYMAYA','GCASH'));
