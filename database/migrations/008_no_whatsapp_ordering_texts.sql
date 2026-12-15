-- Orders are now placed only through the website checkout (no WhatsApp ordering).
-- Replaces two default texts from the original setup that told customers to order / message on WhatsApp:
--   • Contact page: "Order or ask a question on WhatsApp using the green button on every page."
--   • Home page slide "Gifts they'll …": "Message us on WhatsApp and we'll help you pick the perfect gift."
-- Only that exact default wording is replaced. Texts you have changed yourself, all other pages and slides, and all
-- products, customers and orders are not touched. Safe to run more than once.
-- (Until this is run the shop already hides these sentences when showing the pages.)
UPDATE pages SET body = REPLACE(body, 'Order or ask a question on WhatsApp using the green button on every page.', 'Order online any time on this website, or ask us a question by phone, email or the form on this page.'), updated_at = NOW()
  WHERE body LIKE '%Order or ask a question on WhatsApp using the green button on every page.%';
UPDATE banners SET text = 'Gifts for every age, with gift wrapping. Ask us and we''ll help you pick the perfect gift.'
  WHERE text = 'Gifts for every age, with gift wrapping. Message us on WhatsApp and we''ll help you pick the perfect gift.';
