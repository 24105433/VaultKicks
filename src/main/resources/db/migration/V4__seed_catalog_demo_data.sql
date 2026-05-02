-- Demo catalog data for local development.
-- These products are pre-verified so they appear in public listing immediately.
-- Do not deploy V4 to production — production starts with empty catalog.

INSERT INTO products (id, sku, brand, model, colorway, description, product_condition, base_price, verification_status, active, created_at, updated_at)
VALUES
    ('11111111-1111-1111-1111-111111111111', 'NK-AJ1-RB', 'Nike', 'Air Jordan 1 Retro High', 'Chicago', 'Iconic 1985 colorway, OG materials.', 'NEW', 8500.00, 'AUTHENTIC_VERIFIED', TRUE, NOW(3), NOW(3)),
    ('22222222-2222-2222-2222-222222222222', 'AD-YZY-350', 'Adidas', 'Yeezy Boost 350 V2', 'Zebra', 'Primeknit upper, BOOST midsole.', 'NEW', 12000.00, 'AUTHENTIC_VERIFIED', TRUE, NOW(3), NOW(3)),
    ('33333333-3333-3333-3333-333333333333', 'NB-990V5', 'New Balance', '990v5', 'Grey', 'Made in USA flagship.', 'LIKE_NEW', 7200.00, 'AUTHENTIC_VERIFIED', TRUE, NOW(3), NOW(3)),
    ('44444444-4444-4444-4444-444444444444', 'NK-DUNK-PND', 'Nike', 'Dunk Low', 'Panda', 'Black/white classic.', 'NEW', 6800.00, 'PENDING', TRUE, NOW(3), NOW(3));

INSERT INTO size_variants (id, product_id, size_label, stock_on_hand, committed_qty, price_override, active, created_at, updated_at)
VALUES
    ('a1000001-1111-1111-1111-111111111101', '11111111-1111-1111-1111-111111111111', 'US 8',  3, 0, NULL, TRUE, NOW(3), NOW(3)),
    ('a1000001-1111-1111-1111-111111111102', '11111111-1111-1111-1111-111111111111', 'US 9',  5, 0, NULL, TRUE, NOW(3), NOW(3)),
    ('a1000001-1111-1111-1111-111111111103', '11111111-1111-1111-1111-111111111111', 'US 10', 2, 0, NULL, TRUE, NOW(3), NOW(3)),
    ('a2000002-2222-2222-2222-222222222201', '22222222-2222-2222-2222-222222222222', 'US 9',  4, 0, NULL, TRUE, NOW(3), NOW(3)),
    ('a2000002-2222-2222-2222-222222222202', '22222222-2222-2222-2222-222222222222', 'US 10', 2, 0, NULL, TRUE, NOW(3), NOW(3)),
    ('a2000002-2222-2222-2222-222222222203', '22222222-2222-2222-2222-222222222222', 'US 11', 0, 0, NULL, TRUE, NOW(3), NOW(3)),
    ('a3000003-3333-3333-3333-333333333301', '33333333-3333-3333-3333-333333333333', 'US 9',  6, 0, NULL, TRUE, NOW(3), NOW(3)),
    ('a3000003-3333-3333-3333-333333333302', '33333333-3333-3333-3333-333333333333', 'US 10', 8, 0, NULL, TRUE, NOW(3), NOW(3)),
    ('a4000004-4444-4444-4444-444444444401', '44444444-4444-4444-4444-444444444444', 'US 9',  3, 0, NULL, TRUE, NOW(3), NOW(3));

INSERT INTO product_images (id, product_id, image_url, sort_order, created_at, updated_at)
VALUES
    ('b1000001-1111-1111-1111-111111111101', '11111111-1111-1111-1111-111111111111', 'https://placehold.co/600x400?text=AJ1+Chicago', 0, NOW(3), NOW(3)),
    ('b2000002-2222-2222-2222-222222222201', '22222222-2222-2222-2222-222222222222', 'https://placehold.co/600x400?text=Yeezy+Zebra', 0, NOW(3), NOW(3)),
    ('b3000003-3333-3333-3333-333333333301', '33333333-3333-3333-3333-333333333333', 'https://placehold.co/600x400?text=NB+990v5', 0, NOW(3), NOW(3)),
    ('b4000004-4444-4444-4444-444444444401', '44444444-4444-4444-4444-444444444444', 'https://placehold.co/600x400?text=Dunk+Panda', 0, NOW(3), NOW(3));
