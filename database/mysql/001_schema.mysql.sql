-- Zeekaboo database schema (MySQL 8 / MariaDB 10.4+, InnoDB, utf8mb4)
-- Applied automatically when the app starts (npm start) or with: npm run migrate
-- You can also import database/schema.sql by hand in phpMyAdmin.
-- All dates are stored in UTC.

-- ───────────── Admin users ─────────────
CREATE TABLE IF NOT EXISTS admins (
  id INT AUTO_INCREMENT PRIMARY KEY,
  email VARCHAR(190) NOT NULL,
  name VARCHAR(100) NOT NULL DEFAULT 'Admin',
  password_hash VARCHAR(100) NOT NULL,
  role VARCHAR(10) NOT NULL DEFAULT 'staff',            -- owner | staff
  active TINYINT(1) NOT NULL DEFAULT 1,
  last_login_at DATETIME NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY admins_email_uq (email),
  CONSTRAINT admins_role_chk CHECK (role IN ('owner','staff'))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ───────────── Customers ─────────────
CREATE TABLE IF NOT EXISTS customers (
  id INT AUTO_INCREMENT PRIMARY KEY,
  email VARCHAR(190) NOT NULL,
  name VARCHAR(100) NOT NULL,
  phone VARCHAR(20) NOT NULL DEFAULT '',
  password_hash VARCHAR(100) NOT NULL,
  status VARCHAR(10) NOT NULL DEFAULT 'active',         -- active | blocked
  last_login_at DATETIME NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY customers_email_uq (email),
  KEY customers_phone_idx (phone),
  KEY customers_created_idx (created_at),
  CONSTRAINT customers_status_chk CHECK (status IN ('active','blocked'))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS customer_addresses (
  id INT AUTO_INCREMENT PRIMARY KEY,
  customer_id INT NOT NULL,
  label VARCHAR(40) NOT NULL DEFAULT 'Home',
  name VARCHAR(100) NOT NULL,
  phone VARCHAR(20) NOT NULL,
  city VARCHAR(80) NOT NULL,
  address VARCHAR(400) NOT NULL,
  is_default TINYINT(1) NOT NULL DEFAULT 0,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  KEY customer_addresses_customer_idx (customer_id),
  CONSTRAINT customer_addresses_customer_fk FOREIGN KEY (customer_id) REFERENCES customers(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Password reset links (only a SHA-256 hash of the token is stored)
CREATE TABLE IF NOT EXISTS password_resets (
  id INT AUTO_INCREMENT PRIMARY KEY,
  customer_id INT NOT NULL,
  token_hash CHAR(64) NOT NULL,
  expires_at DATETIME NOT NULL,
  used_at DATETIME NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY password_resets_token_uq (token_hash),
  KEY password_resets_customer_idx (customer_id),
  CONSTRAINT password_resets_customer_fk FOREIGN KEY (customer_id) REFERENCES customers(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ───────────── Catalogue ─────────────
CREATE TABLE IF NOT EXISTS categories (
  id INT AUTO_INCREMENT PRIMARY KEY,
  slug VARCHAR(100) NOT NULL,
  name VARCHAR(100) NOT NULL,
  description VARCHAR(400) NOT NULL DEFAULT '',
  image VARCHAR(500) NOT NULL DEFAULT '',               -- optional photo (replaces the cartoon on the home page tile)
  image_key VARCHAR(200) NOT NULL DEFAULT '',
  art VARCHAR(20) NOT NULL DEFAULT 'blocks',
  color VARCHAR(20) NOT NULL DEFAULT 'pink',
  extra_art TEXT NOT NULL,
  position INT NOT NULL DEFAULT 0,
  active TINYINT(1) NOT NULL DEFAULT 1,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY categories_slug_uq (slug),
  KEY categories_position_idx (position)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS products (
  id INT AUTO_INCREMENT PRIMARY KEY,
  slug VARCHAR(160) NOT NULL,
  name VARCHAR(160) NOT NULL,
  description TEXT NOT NULL,
  category_id INT NULL,
  ages VARCHAR(100) NOT NULL DEFAULT '[]',
  price INT NOT NULL,
  compare_at INT NULL,                                  -- "was" price; shows the product as on sale
  stock INT NOT NULL DEFAULT 0,                         -- units available to sell right now
  sku VARCHAR(80) NOT NULL DEFAULT '',
  badge VARCHAR(30) NOT NULL DEFAULT '',
  featured TINYINT(1) NOT NULL DEFAULT 0,
  active TINYINT(1) NOT NULL DEFAULT 1,
  art VARCHAR(20) NOT NULL DEFAULT 'blocks',
  color VARCHAR(20) NOT NULL DEFAULT 'pink',
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY products_slug_uq (slug),
  KEY products_category_idx (category_id),
  KEY products_active_idx (active, featured),
  KEY products_sku_idx (sku),
  KEY products_stock_idx (stock),
  CONSTRAINT products_category_fk FOREIGN KEY (category_id) REFERENCES categories(id) ON DELETE SET NULL,
  CONSTRAINT products_price_chk CHECK (price >= 0),
  CONSTRAINT products_stock_chk CHECK (stock >= 0)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS product_images (
  id INT AUTO_INCREMENT PRIMARY KEY,
  product_id INT NOT NULL,
  small VARCHAR(500) NOT NULL,
  large VARCHAR(500) NOT NULL,
  storage_key VARCHAR(200) NOT NULL DEFAULT '',
  position INT NOT NULL DEFAULT 0,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  KEY product_images_product_idx (product_id, position),
  CONSTRAINT product_images_product_fk FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Every stock change (orders, cancellations, manual adjustments) – the inventory history
CREATE TABLE IF NOT EXISTS inventory_movements (
  id INT AUTO_INCREMENT PRIMARY KEY,
  product_id INT NOT NULL,
  change_qty INT NOT NULL,                              -- negative = stock out, positive = stock in
  stock_after INT NOT NULL,
  reason VARCHAR(20) NOT NULL,                          -- order | cancel | restock | adjustment | refund | initial
  note VARCHAR(255) NOT NULL DEFAULT '',
  order_id INT NULL,
  admin_id INT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  KEY inventory_movements_product_idx (product_id, created_at),
  KEY inventory_movements_order_idx (order_id),
  CONSTRAINT inventory_movements_product_fk FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE,
  CONSTRAINT inventory_movements_admin_fk FOREIGN KEY (admin_id) REFERENCES admins(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Uploaded files kept in MySQL when STORAGE_DRIVER=database
CREATE TABLE IF NOT EXISTS media (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(200) NOT NULL,
  mime VARCHAR(50) NOT NULL,
  data MEDIUMBLOB NOT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY media_name_uq (name)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ───────────── Discounts ─────────────
CREATE TABLE IF NOT EXISTS coupons (
  id INT AUTO_INCREMENT PRIMARY KEY,
  code VARCHAR(40) NOT NULL,
  type VARCHAR(10) NOT NULL,                            -- percent | fixed
  value INT NOT NULL,
  min_order INT NOT NULL DEFAULT 0,
  max_uses INT NULL,
  used INT NOT NULL DEFAULT 0,
  starts_at DATETIME NULL,
  ends_at DATETIME NULL,
  active TINYINT(1) NOT NULL DEFAULT 1,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY coupons_code_uq (code),
  CONSTRAINT coupons_type_chk CHECK (type IN ('percent','fixed'))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ───────────── Orders ─────────────
CREATE TABLE IF NOT EXISTS orders (
  id INT AUTO_INCREMENT PRIMARY KEY,
  number VARCHAR(40) NOT NULL,
  access_token VARCHAR(64) NOT NULL,                    -- private key in the customer's order link
  idempotency_key VARCHAR(64) NULL,                     -- stops the same checkout being submitted twice
  customer_id INT NULL,                                 -- NULL = guest checkout
  status VARCHAR(20) NOT NULL DEFAULT 'pending',
  payment_method VARCHAR(20) NOT NULL,
  payment_status VARCHAR(30) NOT NULL DEFAULT 'unpaid',
  payment_ref VARCHAR(100) NOT NULL DEFAULT '',
  customer_name VARCHAR(100) NOT NULL,
  phone VARCHAR(20) NOT NULL,
  email VARCHAR(190) NOT NULL DEFAULT '',
  city VARCHAR(80) NOT NULL,
  address VARCHAR(400) NOT NULL,
  notes VARCHAR(400) NOT NULL DEFAULT '',
  subtotal INT NOT NULL,
  discount INT NOT NULL DEFAULT 0,
  delivery_fee INT NOT NULL DEFAULT 0,
  total INT NOT NULL,
  coupon_code VARCHAR(40) NOT NULL DEFAULT '',
  stock_restored TINYINT(1) NOT NULL DEFAULT 0,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY orders_number_uq (number),
  UNIQUE KEY orders_idempotency_uq (idempotency_key),
  KEY orders_created_idx (created_at),
  KEY orders_status_idx (status),
  KEY orders_payment_status_idx (payment_status),
  KEY orders_phone_idx (phone),
  KEY orders_customer_idx (customer_id),
  CONSTRAINT orders_customer_fk FOREIGN KEY (customer_id) REFERENCES customers(id) ON DELETE SET NULL,
  CONSTRAINT orders_status_chk CHECK (status IN ('pending','confirmed','packed','shipped','delivered','cancelled')),
  CONSTRAINT orders_payment_status_chk CHECK (payment_status IN ('unpaid','awaiting_verification','paid','failed','refunded')),
  CONSTRAINT orders_method_chk CHECK (payment_method IN ('cod','bank','payfast'))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

ALTER TABLE inventory_movements ADD CONSTRAINT inventory_movements_order_fk FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE SET NULL;

CREATE TABLE IF NOT EXISTS order_items (
  id INT AUTO_INCREMENT PRIMARY KEY,
  order_id INT NOT NULL,
  product_id INT NULL,
  name VARCHAR(160) NOT NULL,
  sku VARCHAR(80) NOT NULL DEFAULT '',
  price INT NOT NULL,
  qty INT NOT NULL,
  image VARCHAR(500) NOT NULL DEFAULT '',
  KEY order_items_order_idx (order_id),
  KEY order_items_product_idx (product_id),
  CONSTRAINT order_items_order_fk FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE,
  CONSTRAINT order_items_product_fk FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE SET NULL,
  CONSTRAINT order_items_qty_chk CHECK (qty > 0)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Timeline the customer sees on their order page
CREATE TABLE IF NOT EXISTS order_events (
  id INT AUTO_INCREMENT PRIMARY KEY,
  order_id INT NOT NULL,
  message VARCHAR(500) NOT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  KEY order_events_order_idx (order_id),
  CONSTRAINT order_events_order_fk FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Every order-status and payment-status change, with who made it
CREATE TABLE IF NOT EXISTS order_status_history (
  id INT AUTO_INCREMENT PRIMARY KEY,
  order_id INT NOT NULL,
  field VARCHAR(20) NOT NULL,                           -- status | payment_status
  from_value VARCHAR(30) NOT NULL DEFAULT '',
  to_value VARCHAR(30) NOT NULL,
  changed_by VARCHAR(20) NOT NULL DEFAULT 'system',     -- admin | customer | gateway | system
  admin_id INT NULL,
  note VARCHAR(300) NOT NULL DEFAULT '',
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  KEY order_status_history_order_idx (order_id),
  CONSTRAINT order_status_history_order_fk FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE,
  CONSTRAINT order_status_history_admin_fk FOREIGN KEY (admin_id) REFERENCES admins(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ───────────── Payments ─────────────
-- One row per payment for an order (COD collection, bank transfer, online payment attempt)
CREATE TABLE IF NOT EXISTS payments (
  id INT AUTO_INCREMENT PRIMARY KEY,
  order_id INT NOT NULL,
  provider VARCHAR(20) NOT NULL,                        -- cod | bank | payfast
  amount INT NOT NULL,
  currency CHAR(3) NOT NULL DEFAULT 'PKR',
  status VARCHAR(30) NOT NULL DEFAULT 'pending',        -- pending | awaiting_verification | paid | failed | refunded
  transaction_id VARCHAR(100) NOT NULL DEFAULT '',
  verified TINYINT(1) NOT NULL DEFAULT 0,               -- 1 only after a signed gateway response or an admin check
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  KEY payments_order_idx (order_id),
  KEY payments_txn_idx (transaction_id),
  CONSTRAINT payments_order_fk FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Raw messages from the payment gateway (for checking problems)
CREATE TABLE IF NOT EXISTS payment_logs (
  id INT AUTO_INCREMENT PRIMARY KEY,
  order_id INT NULL,
  provider VARCHAR(30) NOT NULL,
  kind VARCHAR(30) NOT NULL,
  valid TINYINT(1) NOT NULL DEFAULT 0,
  payload TEXT NOT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  KEY payment_logs_order_idx (order_id),
  CONSTRAINT payment_logs_order_fk FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Bank/wallet transfer screenshots (kept in the database so only admins can see them)
CREATE TABLE IF NOT EXISTS payment_proofs (
  id INT AUTO_INCREMENT PRIMARY KEY,
  order_id INT NOT NULL,
  mime VARCHAR(50) NOT NULL,
  data MEDIUMBLOB NOT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  KEY payment_proofs_order_idx (order_id),
  CONSTRAINT payment_proofs_order_fk FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ───────────── Website content ─────────────
-- Home page banner slides
CREATE TABLE IF NOT EXISTS banners (
  id INT AUTO_INCREMENT PRIMARY KEY,
  position INT NOT NULL DEFAULT 0,
  theme VARCHAR(10) NOT NULL DEFAULT 'aqua',
  tag VARCHAR(40) NOT NULL DEFAULT '',
  title VARCHAR(40) NOT NULL DEFAULT '',
  highlight VARCHAR(40) NOT NULL DEFAULT '',
  text VARCHAR(200) NOT NULL DEFAULT '',
  button VARCHAR(30) NOT NULL DEFAULT '',
  link VARCHAR(200) NOT NULL DEFAULT '/shop',
  sticker VARCHAR(30) NOT NULL DEFAULT '',
  art VARCHAR(10) NOT NULL DEFAULT 'mascot',
  image VARCHAR(300) NOT NULL DEFAULT '',
  active TINYINT(1) NOT NULL DEFAULT 1,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  KEY banners_position_idx (active, position)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Information pages (shipping, returns, privacy, terms, contact, about, and pages you add)
CREATE TABLE IF NOT EXISTS pages (
  slug VARCHAR(80) PRIMARY KEY,
  title VARCHAR(160) NOT NULL,
  body MEDIUMTEXT NOT NULL,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Store settings (one JSON document: name, contact details, delivery, payments, SEO…)
CREATE TABLE IF NOT EXISTS settings (
  name VARCHAR(50) PRIMARY KEY,
  value MEDIUMTEXT NOT NULL,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Login sessions (admins and customers)
CREATE TABLE IF NOT EXISTS sessions (
  sid VARCHAR(128) PRIMARY KEY,
  sess TEXT NOT NULL,
  expire DATETIME NOT NULL,
  KEY sessions_expire_idx (expire)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
