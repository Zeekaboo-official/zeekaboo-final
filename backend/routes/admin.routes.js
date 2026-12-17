// /api/admin/… – admin panel API. Everything except login needs an admin session; some parts need the owner role.
const express = require('express');
const limit = require('../middleware/rate-limit');
const upload = require('../middleware/upload');
const { requireAdmin, requireOwner } = require('../middleware/auth');
const { asyncHandler: h } = require('../utils/errors');
const auth = require('../controllers/admin/auth.controller');
const dashboard = require('../controllers/admin/dashboard.controller');
const products = require('../controllers/admin/products.controller');
const categories = require('../controllers/admin/categories.controller');
const brands = require('../controllers/admin/brands.controller');
const inventory = require('../controllers/admin/inventory.controller');
const orders = require('../controllers/admin/orders.controller');
const customers = require('../controllers/admin/customers.controller');
const coupons = require('../controllers/admin/coupons.controller');
const pages = require('../controllers/admin/pages.controller');
const settings = require('../controllers/admin/settings.controller');
const users = require('../controllers/admin/users.controller');

const r = express.Router();
r.use((req, res, next) => { res.set('Cache-Control', 'no-store'); next(); });
r.post('/login', limit.login, h(auth.login));
r.post('/logout', auth.logout);
r.use(requireAdmin);

r.get('/me', h(auth.me));
r.post('/password', limit.login, h(auth.password));
r.put('/profile', h(auth.profile));
r.get('/dashboard', h(dashboard.dashboard));

// Any change saved in the admin panel: forget the cached shop start-up data and SEO tags, so the shop shows it at once
r.use((req, res, next) => {
  if (req.method !== 'GET') res.on('finish', () => { if (res.statusCode < 400) { require('../controllers/store.controller').clearBootCache(); require('../services/seo').clearCache(); } });
  next();
});

r.get('/products', h(products.list));
r.post('/products', h(products.create));
r.post('/products/import', h(products.importRows));
r.post('/products/images-by-sku', limit.bulkUploads, upload.images(8).array('images', 8), h(products.imagesBySku));
r.get('/products/:id', h(products.get));
r.put('/products/:id', h(products.update));
r.patch('/products/:id', h(products.patch));
r.delete('/products/:id', h(products.remove));
r.post('/products/:id/images', limit.uploads, upload.images(8).array('images', 8), h(products.addImages));
r.put('/products/:id/images/order', h(products.orderImages));
r.patch('/products/:id/images/:imageId', h(products.imageText));
r.put('/products/:id/images/:imageId', limit.uploads, upload.images(1).single('image'), h(products.replaceImage));
r.delete('/products/:id/images/:imageId', h(products.deleteImage));

r.get('/categories', h(categories.list));
r.post('/categories', h(categories.create));
r.put('/categories/:id', h(categories.update));
r.delete('/categories/:id', h(categories.remove));
r.post('/categories/:id/image', limit.uploads, upload.images(1).single('image'), h(categories.setImage));
r.delete('/categories/:id/image', h(categories.removeImage));

r.get('/brands', h(brands.list));
r.post('/brands', h(brands.create));
r.put('/brands/:id', h(brands.update));
r.delete('/brands/:id', h(brands.remove));
r.post('/brands/:id/logo', limit.uploads, upload.images(1).single('image'), h(brands.setLogo));

r.get('/inventory', h(inventory.list));
r.get('/inventory/movements', h(inventory.movements));
r.post('/inventory/:id/adjust', h(inventory.adjust));

r.get('/orders', h(orders.list));
r.get('/orders.csv', h(orders.csv));
r.get('/orders/:id', h(orders.get));
r.get('/orders/:id/proof/:proofId', h(orders.proof));
r.put('/orders/:id', h(orders.update));

r.get('/customers', h(customers.list));
r.get('/subscribers', h(customers.subscribers));
r.get('/subscribers.csv', h(customers.subscribersCsv));
r.delete('/subscribers/:id', h(customers.removeSubscriber));
r.get('/messages', h(customers.messages));
r.patch('/messages/:id', h(customers.messageStatus));
r.delete('/messages/:id', h(customers.removeMessage));
r.get('/reviews', h(customers.reviews));
r.post('/reviews', h(customers.addReview));
r.put('/reviews/:id', h(customers.saveReview));
r.delete('/reviews/:id', h(customers.removeReview));
r.get('/customers/:id', h(customers.get));
r.patch('/customers/:id', h(customers.setStatus));

r.get('/coupons', h(coupons.list));
r.post('/coupons', h(coupons.create));
r.put('/coupons/:id', h(coupons.update));
r.delete('/coupons/:id', h(coupons.remove));

r.get('/pages', h(pages.list));
r.put('/pages/:slug', h(pages.save));
r.delete('/pages/:slug', h(pages.remove));

// Owner only
r.get('/settings', requireOwner, h(settings.get));
r.put('/settings', requireOwner, h(settings.save));
r.post('/uploads/banner', requireOwner, limit.uploads, upload.images(1).single('image'), h(settings.uploadBanner));
r.get('/users', requireOwner, h(users.list));
r.post('/users', requireOwner, h(users.create));
r.patch('/users/:id', requireOwner, h(users.update));

r.use((req, res) => res.status(404).json({ error: 'Not found' }));
module.exports = r;
