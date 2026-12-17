// Customer accounts API (/api/account/…)
const customers = require('../services/customers');
const notify = require('../services/notifications');
const { getSettings } = require('../services/settings');
const { HttpError } = require('../utils/errors');
const otp = require('../services/otp');

// New session id at every login (stops session fixation); the admin login in the same browser is kept
function startSession(req, customerId) {
  return new Promise((resolve, reject) => {
    const adminId = req.session.adminId;
    req.session.regenerate((err) => {
      if (err) return reject(err);
      req.session.customerId = customerId;
      if (adminId) req.session.adminId = adminId;
      resolve();
    });
  });
}

exports.register = async (req, res) => {
  // with email codes switched on, accounts are created only through the code step below
  if (otp.enabled()) throw new HttpError('Please confirm your email with the code we send you.', 400);
  const c = await customers.register(req.body || {});
  await startSession(req, c.id);
  notify.welcome(c);
  res.status(201).json({ customer: c });
};

exports.login = async (req, res) => {
  const c = await customers.login(req.body.email, req.body.password);
  await startSession(req, c.id);
  res.json({ customer: c });
};

// ----- email codes (OTP) -----
const cleanEmail = (e) => String(e || '').trim().toLowerCase().slice(0, 160);

// Sign-up step 1: check the form, then email a 6-digit code (also used for "Send a new code")
exports.registerStart = async (req, res) => {
  if (!otp.enabled()) throw new HttpError('Email codes are not set up on this shop.', 400);
  const r = await customers.prepareRegistration(req.body || {});
  const sent = await otp.send('register', r.email, JSON.stringify({ name: r.name, phone: r.phone, hash: r.hash }));
  res.json({ ok: true, email: r.email, ...sent });
};

// Sign-up step 2: the code from the email creates the account and logs the customer in
exports.registerVerify = async (req, res) => {
  const email = cleanEmail(req.body && req.body.email);
  const payload = JSON.parse(await otp.verify('register', email, req.body && req.body.code));
  const c = await customers.createAccount({ ...payload, email });
  await startSession(req, c.id);
  notify.welcome(c);
  res.status(201).json({ customer: c });
};

// Log in with a code, step 1. Same answer whether or not the email has an account.
exports.loginCodeStart = async (req, res) => {
  if (!otp.enabled()) throw new HttpError('Email codes are not set up on this shop.', 400);
  const email = cleanEmail(req.body && req.body.email);
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new HttpError('Please enter a valid email address.');
  const c = await customers.findActive(email);
  if (c) await otp.send('login', email);
  res.json({ ok: true, expiresIn: otp.TTL_MIN * 60, resendIn: 60, message: 'If an account exists for this email, we have sent a 6-digit code. Please check your inbox (and spam folder).' });
};

// Log in with a code, step 2
exports.loginCodeVerify = async (req, res) => {
  const email = cleanEmail(req.body && req.body.email);
  await otp.verify('login', email, req.body && req.body.code);
  const c = await customers.findActive(email);
  if (!c) throw new HttpError('This account cannot log in. Please contact us.', 403);
  await customers.touchLogin(c.id);
  await startSession(req, c.id);
  res.json({ customer: { id: c.id, email: c.email, name: c.name, phone: c.phone } });
};

exports.logout = (req, res) => { delete req.session.customerId; res.json({ ok: true }); };

exports.me = async (req, res) => {
  if (!req.customer) return res.json({ customer: null });
  res.json({ customer: req.customer, addresses: await customers.listAddresses(req.customer.id) });
};

exports.updateProfile = async (req, res) => res.json({ customer: await customers.updateProfile(req.customer.id, req.body || {}) });

exports.changePassword = async (req, res) => {
  await customers.changePassword(req.customer.id, req.body.current, req.body.next);
  res.json({ ok: true });
};

exports.addresses = async (req, res) => res.json({ items: await customers.listAddresses(req.customer.id) });
exports.saveAddress = async (req, res) => {
  const id = await customers.saveAddress(req.customer.id, req.params.id || null, req.body || {}, (await getSettings()).cities);
  res.status(req.params.id ? 200 : 201).json({ id, items: await customers.listAddresses(req.customer.id) });
};
exports.deleteAddress = async (req, res) => {
  await customers.deleteAddress(req.customer.id, req.params.id);
  res.json({ items: await customers.listAddresses(req.customer.id) });
};

exports.orders = async (req, res) => res.json({ items: await customers.listOrders(req.customer.id) });

// Always gives the same answer, so nobody can find out which emails have accounts
exports.forgotPassword = async (req, res) => {
  const r = await customers.createResetToken(req.body.email);
  if (r) notify.passwordReset(r.customer, r.token);
  res.json({ ok: true, message: 'If an account exists for this email, we have sent a link to reset the password. Please check your inbox (and spam folder).' });
};

exports.resetPassword = async (req, res) => {
  if (!req.body.token) throw new HttpError('This reset link is invalid.');
  const id = await customers.resetPassword(req.body.token, req.body.password);
  await startSession(req, id);
  res.json({ ok: true });
};

// ----- wish list (logged-in customers) -----
const wishlist = require('../services/wishlist');
exports.wishlist = async (req, res) => res.json(req.customer ? { ids: await wishlist.ids(req.customer.id) } : { guest: true, ids: [] });
// body: { ids: [productId…] } – one toy (heart button) or the whole browser list after logging in
exports.wishlistAdd = async (req, res) => res.json({ ids: await wishlist.add(req.customer.id, (req.body || {}).ids) });
exports.wishlistRemove = async (req, res) => res.json({ ids: await wishlist.remove(req.customer.id, req.params.productId) });
