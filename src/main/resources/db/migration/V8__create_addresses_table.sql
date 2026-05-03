-- Phase 9.6: address book per user.
-- Default address tracking is enforced in the service layer (MySQL doesn't
-- support partial unique indexes). Service code wraps default-changes in
-- @Transactional methods that demote existing defaults before promoting.

CREATE TABLE addresses (
    id                  CHAR(36)     NOT NULL PRIMARY KEY,
    user_id             CHAR(36)     NOT NULL,
    label               VARCHAR(50)  NULL,
    recipient_name      VARCHAR(150) NOT NULL,
    phone               VARCHAR(30)  NOT NULL,
    address_line_1      VARCHAR(200) NOT NULL,
    address_line_2      VARCHAR(200) NULL,
    city                VARCHAR(100) NOT NULL,
    province            VARCHAR(100) NOT NULL,
    zip_code            VARCHAR(20)  NOT NULL,
    country             VARCHAR(2)   NOT NULL DEFAULT 'PH',
    is_default          BOOLEAN      NOT NULL DEFAULT FALSE,
    created_at          DATETIME(6)  NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    updated_at          DATETIME(6)  NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
    CONSTRAINT fk_addresses_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    CONSTRAINT chk_country CHECK (country = 'PH')
) ENGINE=InnoDB;

CREATE INDEX idx_addresses_user ON addresses(user_id);
CREATE INDEX idx_addresses_user_default ON addresses(user_id, is_default);
