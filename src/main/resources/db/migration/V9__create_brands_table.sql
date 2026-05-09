CREATE TABLE brands (
    id CHAR(36) NOT NULL PRIMARY KEY,
    name VARCHAR(100) NOT NULL UNIQUE,
    created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    updated_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3)
);

INSERT INTO brands (id, name)
SELECT UUID(), TRIM(brand)
FROM products
WHERE brand IS NOT NULL AND TRIM(brand) <> ''
GROUP BY TRIM(brand);

INSERT INTO brands (id, name)
SELECT UUID(), seed.name
FROM (
    SELECT 'Adidas' AS name
    UNION ALL SELECT 'Asics'
    UNION ALL SELECT 'Converse'
    UNION ALL SELECT 'Hoka'
    UNION ALL SELECT 'New Balance'
    UNION ALL SELECT 'Nike'
    UNION ALL SELECT 'Puma'
    UNION ALL SELECT 'Skechers'
    UNION ALL SELECT 'Vans'
) seed
WHERE NOT EXISTS (
    SELECT 1 FROM brands b WHERE LOWER(b.name) = LOWER(seed.name)
);

ALTER TABLE products ADD COLUMN brand_id CHAR(36) NULL;

UPDATE products p
SET brand_id = (
    SELECT b.id
    FROM brands b
    WHERE LOWER(TRIM(p.brand)) = LOWER(b.name)
    LIMIT 1
);

ALTER TABLE products MODIFY COLUMN brand_id CHAR(36) NOT NULL;
ALTER TABLE products ADD CONSTRAINT fk_product_brand
    FOREIGN KEY (brand_id) REFERENCES brands(id);

CREATE INDEX idx_products_brand_id ON products(brand_id);

DROP INDEX idx_products_brand ON products;
DROP INDEX idx_products_brand_model ON products;
ALTER TABLE products DROP COLUMN brand;

CREATE INDEX idx_products_brand_model ON products(brand_id, model);
