-- Products table — top-level product entity
CREATE TABLE products (
    id CHAR(36) NOT NULL PRIMARY KEY,
    sku VARCHAR(50) NOT NULL,
    brand VARCHAR(100) NOT NULL,
    model VARCHAR(150) NOT NULL,
    colorway VARCHAR(150),
    description TEXT,
    product_condition VARCHAR(20) NOT NULL,
    base_price DECIMAL(10, 2) NOT NULL,
    verification_status VARCHAR(30) NOT NULL DEFAULT 'PENDING',
    active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    updated_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
    CONSTRAINT uq_products_sku UNIQUE (sku),
    CONSTRAINT chk_products_condition CHECK (product_condition IN ('NEW', 'LIKE_NEW', 'GENTLY_USED')),
    CONSTRAINT chk_products_verification CHECK (verification_status IN ('PENDING', 'AUTHENTIC_VERIFIED', 'REJECTED')),
    CONSTRAINT chk_products_base_price CHECK (base_price >= 0)
);

CREATE INDEX idx_products_brand ON products (brand);
CREATE INDEX idx_products_verification_active ON products (verification_status, active);
CREATE INDEX idx_products_brand_model ON products (brand, model);

-- Size variants — per-size SKU with its own stock
CREATE TABLE size_variants (
    id CHAR(36) NOT NULL PRIMARY KEY,
    product_id CHAR(36) NOT NULL,
    size_label VARCHAR(20) NOT NULL,
    stock_on_hand INT NOT NULL DEFAULT 0,
    committed_qty INT NOT NULL DEFAULT 0,
    price_override DECIMAL(10, 2),
    active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    updated_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
    CONSTRAINT fk_size_variants_product FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE,
    CONSTRAINT uq_size_variants_product_size UNIQUE (product_id, size_label),
    CONSTRAINT chk_size_variants_stock CHECK (stock_on_hand >= 0),
    CONSTRAINT chk_size_variants_committed CHECK (committed_qty >= 0),
    CONSTRAINT chk_size_variants_committed_le_stock CHECK (committed_qty <= stock_on_hand),
    CONSTRAINT chk_size_variants_price CHECK (price_override IS NULL OR price_override >= 0)
);

CREATE INDEX idx_size_variants_product ON size_variants (product_id);

-- Product images — URL pointers to Cloudinary (actual files stored externally)
CREATE TABLE product_images (
    id CHAR(36) NOT NULL PRIMARY KEY,
    product_id CHAR(36) NOT NULL,
    image_url VARCHAR(500) NOT NULL,
    sort_order INT NOT NULL DEFAULT 0,
    created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    updated_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
    CONSTRAINT fk_product_images_product FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE
);

CREATE INDEX idx_product_images_product ON product_images (product_id, sort_order);

-- Authenticity reviews — admin decision log per product
CREATE TABLE authenticity_reviews (
    id CHAR(36) NOT NULL PRIMARY KEY,
    product_id CHAR(36) NOT NULL,
    reviewer_user_id CHAR(36) NOT NULL,
    decision VARCHAR(30) NOT NULL,
    notes TEXT,
    reviewed_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    updated_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
    CONSTRAINT fk_authenticity_reviews_product FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE,
    CONSTRAINT fk_authenticity_reviews_reviewer FOREIGN KEY (reviewer_user_id) REFERENCES users(id),
    CONSTRAINT chk_authenticity_reviews_decision CHECK (decision IN ('AUTHENTIC_VERIFIED', 'REJECTED'))
);

CREATE INDEX idx_authenticity_reviews_product ON authenticity_reviews (product_id, reviewed_at);
