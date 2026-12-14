// Customer accounts API (/api/account/…)
const customers = require('../services/customers');
const notify = require('../services/notifications');
const { getSettings } = require('../services/settings');
const { HttpError } = require('../utils/errors');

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
