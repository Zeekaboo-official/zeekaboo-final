// /api/… – public shop API
const express = require('express');
const c = require('../controllers/store.controller');
const limit = require('../middleware/rate-limit');
const upload = require('../middleware/upload');
const { asyncHandler: h } = require('../utils/errors');

const r = express.Router();
r.get('/boot', h(c.boot));
r.get('/boot.js', h(c.bootScript));
r.get('/home', h(c.home));
r.get('/products', h(c.products));
r.get('/products/:slug', h(c.product));
r.get('/search/suggest', limit.suggest, h(c.suggest));
r.get('/brands', h(c.brands));
r.get('/brands/:slug', h(c.brand));
r.get('/pages/:slug', h(c.page));
r.get('/seo', h(c.seoMeta));
r.post('/cart/quote', limit.quote, h(c.quote));
r.post('/orders', limit.orders, h(c.placeOrder));
r.get('/orders/:number', h(c.order));
r.post('/orders/:number/proof', limit.uploads, upload.images(1).single('image'), h(c.transferProof));
r.get('/track', limit.track, h(c.track));
r.post('/newsletter', limit.newsletter, h(c.subscribe));
r.post('/contact', limit.contact, h(c.contact));
r.post('/reviews', limit.reviews, h(c.submitReview));
module.exports = r;
