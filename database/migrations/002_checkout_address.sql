-- Checkout v2: customer first/last name and a Pakistani delivery address in separate parts.
-- customer_name and address keep holding the full name and the full address line, so the admin panel,
-- emails and CSV export keep working unchanged.
ALTER TABLE orders ADD COLUMN IF NOT EXISTS first_name VARCHAR(60) NOT NULL DEFAULT '';
ALTER TABLE orders ADD COLUMN IF NOT EXISTS last_name VARCHAR(60) NOT NULL DEFAULT '';
ALTER TABLE orders ADD COLUMN IF NOT EXISTS country VARCHAR(60) NOT NULL DEFAULT 'Pakistan';
ALTER TABLE orders ADD COLUMN IF NOT EXISTS province VARCHAR(60) NOT NULL DEFAULT '';
ALTER TABLE orders ADD COLUMN IF NOT EXISTS area VARCHAR(120) NOT NULL DEFAULT '';
ALTER TABLE orders ADD COLUMN IF NOT EXISTS street_address VARCHAR(200) NOT NULL DEFAULT '';
ALTER TABLE orders ADD COLUMN IF NOT EXISTS house VARCHAR(80) NOT NULL DEFAULT '';
ALTER TABLE orders ADD COLUMN IF NOT EXISTS postal_code VARCHAR(10) NOT NULL DEFAULT '';
ALTER TABLE orders ADD COLUMN IF NOT EXISTS shipping_method VARCHAR(30) NOT NULL DEFAULT 'standard';
