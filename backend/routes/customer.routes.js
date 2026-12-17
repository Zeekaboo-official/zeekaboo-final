// /api/account/… – customer accounts
const express = require('express');
const c = require('../controllers/customer.controller');
const limit = require('../middleware/rate-limit');
const { requireCustomer } = require('../middleware/auth');
const { asyncHandler: h } = require('../utils/errors');

const r = express.Router();
r.post('/register', limit.register, h(c.register));
r.post('/login', limit.login, h(c.login));
// email codes (OTP): sign-up confirmation and "log in with a code"
r.post('/register/start', limit.otpSend, h(c.registerStart));
r.post('/register/verify', limit.otpVerify, h(c.registerVerify));
r.post('/login/code', limit.otpSend, h(c.loginCodeStart));
r.post('/login/code/verify', limit.otpVerify, h(c.loginCodeVerify));
r.post('/logout', c.logout);
r.post('/forgot-password', limit.passwordReset, h(c.forgotPassword));
r.post('/reset-password', limit.passwordReset, h(c.resetPassword));
r.get('/me', h(c.me));
// wish list: answers { guest: true } (not 401) when nobody is logged in, so the shop can check quietly
r.get('/wishlist', h(c.wishlist));
r.use(requireCustomer);
r.put('/profile', h(c.updateProfile));
r.put('/password', limit.login, h(c.changePassword));
r.get('/addresses', h(c.addresses));
r.post('/addresses', h(c.saveAddress));
r.put('/addresses/:id', h(c.saveAddress));
r.delete('/addresses/:id', h(c.deleteAddress));
r.get('/orders', h(c.orders));
r.post('/wishlist', limit.wishlist, h(c.wishlistAdd));
r.delete('/wishlist/:productId', limit.wishlist, h(c.wishlistRemove));
module.exports = r;
