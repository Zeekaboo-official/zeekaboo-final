// Admin dashboard numbers.
const { query } = require('../../db');
const { getSettings } = require('../../services/settings');
const orders = require('../../services/orders');

exports.dashboard = async (req, res) => {
  const s = await getSettings();
  require('../../platform').background(orders.cancelStaleOnlineOrders().catch(() => {})); // also run here, in case the app was asleep
  const PKT = 5 * 3600 * 1000; const DAY = 86400000; // days are counted in Pakistan time (UTC+5)
  const todayStart = new Date(Math.floor((Date.now() + PKT) / DAY) * DAY - PKT);
  const sum = (since) => query("SELECT COUNT(*) AS n, COALESCE(SUM(total),0) AS t FROM orders WHERE status<>'cancelled' AND created_at >= $1", [since]);
  const [today, week, month, byStatus, recent, low, awaiting, last14, totals] = await Promise.all([
    sum(todayStart), sum(new Date(Date.now() - 7 * DAY)), sum(new Date(Date.now() - 30 * DAY)),
    query('SELECT status, COUNT(*) AS n FROM orders GROUP BY status'),
    query('SELECT id, number, customer_name, city, total, status, payment_method, payment_status, created_at FROM orders ORDER BY created_at DESC LIMIT 8'),
    query('SELECT id, name, stock FROM products WHERE active = TRUE AND stock <= $1 ORDER BY stock ASC, name LIMIT 12', [s.lowStockAlert]),
    query("SELECT COUNT(*) AS n FROM orders WHERE payment_status='awaiting_verification'"),
    query("SELECT total, created_at FROM orders WHERE status<>'cancelled' AND created_at >= $1", [new Date(todayStart.getTime() - 13 * DAY)]),
    query(`SELECT
      (SELECT COALESCE(SUM(total),0) FROM orders WHERE status<>'cancelled') AS sales,
      (SELECT COALESCE(SUM(total),0) FROM orders WHERE payment_status='paid') AS paid,
      (SELECT COUNT(*) FROM orders) AS orders,
      (SELECT COUNT(*) FROM customers) AS customers,
      (SELECT COUNT(*) FROM products) AS products,
      (SELECT COUNT(*) FROM products WHERE active=TRUE) AS "activeProducts"`),
  ]);
  const days = [];
  for (let i = 13; i >= 0; i--) {
    const start = todayStart.getTime() - i * DAY;
    const list = last14.rows.filter((o) => new Date(o.created_at).getTime() >= start && new Date(o.created_at).getTime() < start + DAY);
    days.push({ day: new Date(start + PKT).toISOString().slice(0, 10), total: list.reduce((a, o) => a + o.total, 0), orders: list.length });
  }
  const statusCounts = Object.fromEntries(byStatus.rows.map((x) => [x.status, x.n]));
  res.json({
    today: today.rows[0], week: week.rows[0], month: month.rows[0], byStatus: statusCounts,
    totals: { ...totals.rows[0], pending: statusCounts.pending || 0, completed: statusCounts.delivered || 0 },
    recent: recent.rows, lowStock: low.rows, lowStockAlert: s.lowStockAlert, awaitingPayment: awaiting.rows[0].n, days,
  });
};
