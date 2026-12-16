// Login checks for the admin panel (owner / staff roles) and for customer accounts.
const { query } = require('../db');
const { HttpError, asyncHandler } = require('../utils/errors');

const requireAdmin = asyncHandler(async (req, res, next) => {
  const id = req.session && req.session.adminId;
  if (!id) throw new HttpError('Please log in.', 401);
  const r = await query('SELECT id, email, name, role, active FROM admins WHERE id=$1', [id]);
  const a = r.rows[0];
  if (!a || !a.active) { delete req.session.adminId; throw new HttpError('Please log in.', 401); }
  req.admin = a;
  next();
});

// Only the store owner (role "owner") may change settings, payments and admin users
const requireOwner = (req, res, next) => {
  if (!req.admin || req.admin.role !== 'owner') return next(new HttpError('Only the store owner can do this.', 403));
  next();
};

// Adds req.customer if a customer is logged in (does not require it)
const loadCustomer = asyncHandler(async (req, res, next) => {
  const id = req.session && req.session.customerId;
  if (id) {
    let r;
    // database not reachable for a moment: carry on without the customer (shop pages still work); nothing is deleted
    try { r = await query('SELECT id, email, name, phone, status FROM customers WHERE id=$1', [id]); } catch (e) {
      console.error('[auth] could not load the logged-in customer:', e && e.message);
      return next();
    }
    const c = r.rows[0];
    if (c && c.status === 'active') req.customer = c; else delete req.session.customerId;
  }
  next();
});

const requireCustomer = (req, res, next) => {
  if (!req.customer) return next(new HttpError('Please log in to your account.', 401));
  next();
};

module.exports = { requireAdmin, requireOwner, loadCustomer, requireCustomer };
