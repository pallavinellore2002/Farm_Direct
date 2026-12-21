-- Forward-only MySQL 8 migration. Review and run this once against the
-- FarmDirect database before using checkout. It preserves all existing data.
CREATE TABLE IF NOT EXISTS order_delivery_details (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    order_id BIGINT UNSIGNED NOT NULL,
    customer_name VARCHAR(120) NOT NULL,
    mobile_number VARCHAR(20) NOT NULL,
    delivery_address TEXT NOT NULL,
    city VARCHAR(120) NOT NULL,
    state VARCHAR(120) NOT NULL,
    pin_code VARCHAR(10) NOT NULL,
    instructions TEXT NULL,
    created_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    PRIMARY KEY (id), UNIQUE KEY uq_order_delivery_details_order (order_id),
    CONSTRAINT fk_order_delivery_details_order FOREIGN KEY (order_id) REFERENCES orders(id)
        ON DELETE RESTRICT ON UPDATE RESTRICT
) ENGINE=InnoDB;

INSERT INTO categories (name, slug, description, is_active) VALUES
    ('Vegetables', 'vegetables', 'Fresh vegetables', TRUE),
    ('Fruits', 'fruits', 'Fresh fruits', TRUE),
    ('Grains', 'grains', 'Grains and cereals', TRUE),
    ('Pulses', 'pulses', 'Pulses and legumes', TRUE),
    ('Herbs', 'herbs', 'Fresh herbs', TRUE)
ON DUPLICATE KEY UPDATE is_active = VALUES(is_active);
