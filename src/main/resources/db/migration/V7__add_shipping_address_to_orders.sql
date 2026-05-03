-- Phase 9.5: shipping address collection at checkout.
-- Stored as a snapshot at order time so a future profile address change
-- does not retroactively alter shipping records.

ALTER TABLE orders
    ADD COLUMN shipping_address_snapshot VARCHAR(500) NOT NULL DEFAULT ''
    AFTER total_amount;

-- Existing test rows get '' as the default. Future inserts MUST supply a value
-- (the application enforces NOT BLANK at the validation layer).
-- We keep DEFAULT '' to avoid breaking pre-existing dev data; production
-- deployments should not have any orders rows yet.
