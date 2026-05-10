-- Phase F10a: introduce colorways between products and size_variants / product_images.

CREATE TABLE colorways (
    id CHAR(36) NOT NULL PRIMARY KEY,
    product_id CHAR(36) NOT NULL,
    sku VARCHAR(50) NOT NULL,
    name VARCHAR(150) NOT NULL,
    base_price DECIMAL(10, 2) NOT NULL,
    active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    updated_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
    CONSTRAINT uk_colorways_sku UNIQUE (sku),
    CONSTRAINT fk_colorway_product FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE,
    CONSTRAINT chk_colorways_base_price CHECK (base_price >= 0)
);

CREATE INDEX idx_colorways_product_id ON colorways (product_id);

INSERT INTO colorways (id, product_id, sku, name, base_price, active, created_at, updated_at)
SELECT
    UUID(),
    p.id,
    p.sku,
    COALESCE(NULLIF(TRIM(p.colorway), ''), 'Default') AS name,
    p.base_price,
    p.active,
    p.created_at,
    p.updated_at
FROM products p;

-- size_variants: add colorway_id, backfill, drop product_id
ALTER TABLE size_variants ADD COLUMN colorway_id CHAR(36) NULL AFTER product_id;

UPDATE size_variants
SET colorway_id = (SELECT c.id FROM colorways c WHERE c.product_id = size_variants.product_id);

ALTER TABLE size_variants DROP FOREIGN KEY fk_size_variants_product;

ALTER TABLE size_variants DROP INDEX uq_size_variants_product_size;

DROP INDEX idx_size_variants_product ON size_variants;

ALTER TABLE size_variants DROP COLUMN product_id;

ALTER TABLE size_variants MODIFY COLUMN colorway_id CHAR(36) NOT NULL;

ALTER TABLE size_variants ADD CONSTRAINT fk_size_variants_colorway
    FOREIGN KEY (colorway_id) REFERENCES colorways(id) ON DELETE CASCADE;

ALTER TABLE size_variants ADD CONSTRAINT uq_size_variants_colorway_size UNIQUE (colorway_id, size_label);

CREATE INDEX idx_size_variants_colorway_id ON size_variants (colorway_id);

-- product_images: same pattern
ALTER TABLE product_images ADD COLUMN colorway_id CHAR(36) NULL AFTER product_id;

UPDATE product_images
SET colorway_id = (SELECT c.id FROM colorways c WHERE c.product_id = product_images.product_id);

ALTER TABLE product_images DROP FOREIGN KEY fk_product_images_product;

DROP INDEX idx_product_images_product ON product_images;

ALTER TABLE product_images DROP COLUMN product_id;

ALTER TABLE product_images MODIFY COLUMN colorway_id CHAR(36) NOT NULL;

ALTER TABLE product_images ADD CONSTRAINT fk_product_images_colorway
    FOREIGN KEY (colorway_id) REFERENCES colorways(id) ON DELETE CASCADE;

CREATE INDEX idx_product_images_colorway_id ON product_images (colorway_id, sort_order);

-- product columns moved to colorway (unique index on sku drops with the column)
ALTER TABLE products DROP COLUMN sku;

ALTER TABLE products DROP COLUMN colorway;

ALTER TABLE products DROP COLUMN base_price;
