-- 008_bundle_pricing.sql
-- Wholesale (bundle) pricing: one admin-defined bundle per product.
-- Idempotent: safe to run more than once. Mirrors initializeTables() in src/models/createTables.js.

ALTER TABLE products ADD COLUMN IF NOT EXISTS bundle_size INTEGER;
ALTER TABLE products ADD COLUMN IF NOT EXISTS bundle_price DECIMAL(15,2);
ALTER TABLE products ADD COLUMN IF NOT EXISTS bundle_display_price DECIMAL(15,2);

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'products_bundle_both_or_neither') THEN
    ALTER TABLE products ADD CONSTRAINT products_bundle_both_or_neither
      CHECK ((bundle_size IS NULL) = (bundle_price IS NULL));
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'products_bundle_size_min') THEN
    ALTER TABLE products ADD CONSTRAINT products_bundle_size_min
      CHECK (bundle_size IS NULL OR bundle_size >= 2);
  END IF;
END $$;

ALTER TABLE price_history ADD COLUMN IF NOT EXISTS previous_bundle_price DECIMAL(15,2);
ALTER TABLE price_history ADD COLUMN IF NOT EXISTS new_bundle_price DECIMAL(15,2);
ALTER TABLE price_history ADD COLUMN IF NOT EXISTS previous_bundle_size INTEGER;
ALTER TABLE price_history ADD COLUMN IF NOT EXISTS new_bundle_size INTEGER;

ALTER TABLE cart_items ADD COLUMN IF NOT EXISTS purchase_type VARCHAR(10) NOT NULL DEFAULT 'unit';
-- Pack size the buyer saw when adding a bundle line; a later admin size change flags the line
ALTER TABLE cart_items ADD COLUMN IF NOT EXISTS bundle_size_at_add INTEGER;
ALTER TABLE order_items ADD COLUMN IF NOT EXISTS purchase_type VARCHAR(10) NOT NULL DEFAULT 'unit';
ALTER TABLE order_items ADD COLUMN IF NOT EXISTS bundle_size INTEGER;

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'cart_items_purchase_type_check') THEN
    ALTER TABLE cart_items ADD CONSTRAINT cart_items_purchase_type_check
      CHECK (purchase_type IN ('unit', 'bundle'));
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'order_items_purchase_type_check') THEN
    ALTER TABLE order_items ADD CONSTRAINT order_items_purchase_type_check
      CHECK (purchase_type IN ('unit', 'bundle'));
  END IF;
END $$;

-- One cart row per (user, product, purchase_type): replaces UNIQUE(user_id, product_id)
ALTER TABLE cart_items DROP CONSTRAINT IF EXISTS cart_items_user_id_product_id_key;
CREATE UNIQUE INDEX IF NOT EXISTS uq_cart_items_user_product_type
  ON cart_items(user_id, product_id, purchase_type);
