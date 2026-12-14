// /pay/… – online payment gateway (PayFast). Return/IPN messages are trusted only after their signature is checked.
const express = require('express');
const c = require('../controllers/payments.controller');
const limit = require('../middleware/rate-limit');
const { asyncHandler: h } = require('../utils/errors');

const r = express.Router();
r.all('/payfast/return', limit.limiter(60), h(c.return));
r.all('/payfast/ipn', limit.limiter(300), h(c.ipn));
r.get('/payfast/:number', limit.limiter(30), h(c.start));
module.exports = r;
