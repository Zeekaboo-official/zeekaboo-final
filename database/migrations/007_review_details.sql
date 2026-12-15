-- More details for customer reviews (home page review slider): a short title, the toy the review is about,
-- the order number (a review is shown as "Verified purchase" only when that order really exists in the shop and was
-- not cancelled) and the date the customer wrote it.
-- Only adds new columns to the reviews table (005). Existing reviews and all other data are not touched.
-- Safe to run more than once.
ALTER TABLE reviews ADD COLUMN IF NOT EXISTS title VARCHAR(100) NOT NULL DEFAULT '';
ALTER TABLE reviews ADD COLUMN IF NOT EXISTS product_id INTEGER NULL REFERENCES products(id) ON DELETE SET NULL;
ALTER TABLE reviews ADD COLUMN IF NOT EXISTS order_number VARCHAR(40) NOT NULL DEFAULT '';
ALTER TABLE reviews ADD COLUMN IF NOT EXISTS review_date DATE NULL;
