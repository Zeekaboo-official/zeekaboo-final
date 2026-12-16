// PostgreSQL connection pool (node-postgres "pg").
// query(sql, params) takes $1, $2… placeholders (always sent as bound parameters, never pasted into SQL)
// and returns { rows, rowCount, insertId } – the same shape the rest of the app already uses.
// insertId is filled from "RETURNING id" on INSERT statements.
const { Pool, types } = require('pg');
const config = require('../config');

// COUNT(*) and SUM(integer) come back as BIGINT (type 20); return them as normal numbers like before
types.setTypeParser(20, (v) => (v === null ? null : Number(v)));
// NUMERIC (type 1700) e.g. from SUM over BIGINT → number
types.setTypeParser(1700, (v) => (v === null ? null : Number(v)));

const db = config.db;
const platform = require('../platform');

function makePool(connectionString) {
  if (connectionString) {
    // Cloudflare Hyperdrive: it keeps the real connections to PostgreSQL pooled and encrypted, close to the database
    // query_timeout: a query that gets no answer in 20 s fails with an error instead of leaving the page waiting
    return new Pool({ connectionString, max: 5, idleTimeoutMillis: 5000, connectionTimeoutMillis: 15000, query_timeout: 20000 });
  }
  return new Pool({
    host: db.host,
    port: db.port,
    user: db.user,
    password: db.password,
    database: db.name,
    ssl: db.ssl ? { rejectUnauthorized: db.sslRejectUnauthorized } : undefined,
    max: db.poolSize,
    idleTimeoutMillis: 30000,
    connectionTimeoutMillis: 15000,
    keepAlive: true,
    options: '-c TimeZone=UTC', // every connection works in UTC, as before
  });
}

// Node.js server: one shared pool for the whole app (created on first use).
let nodePool = null;
const getNodePool = () => {
  if (!nodePool) {
    nodePool = makePool(null);
    nodePool.on('error', (err) => console.error('Database connection error:', err.message));
  }
  return nodePool;
};

// Cloudflare Workers: a connection may only be used by the request that opened it, so each request gets its own
// small pool (through Hyperdrive, so this is fast). worker/index.js wraps every request in runWithRequestDb().
function currentPool() {
  if (!platform.isWorkers) return getNodePool();
  const store = platform.context.getStore();
  if (!store) throw new Error('Database used outside a request (wrap the call in runWithRequestDb)');
  if (!store.pool) {
    const hd = platform.bindings.HYPERDRIVE;
    const url = hd ? hd.connectionString : process.env.DATABASE_URL;
    if (!url) throw new Error('No database: add the HYPERDRIVE binding in wrangler.jsonc (or DATABASE_URL)');
    store.pool = makePool(url);
    // when the request's pool is closed, Workers reports the closed sockets as errors – those are expected
    store.pool.on('error', (err) => { if (!store.closing) console.error('Database connection error:', err.message); });
  }
  return store.pool;
}
// Runs fn inside a request context. Background tasks registered with platform.background() and the request's
// database pool are finished/closed afterwards via ctx.waitUntil, so the response is not delayed.
async function runWithRequestDb(fn, ctx) {
  const store = { pending: [] };
  const finish = async () => {
    for (let i = 0; i < store.pending.length; i++) await store.pending[i]; // tasks may add more tasks
    if (store.pool) { store.closing = true; await store.pool.end().catch(() => {}); }
  };
  try {
    return await platform.context.run(store, fn);
  } finally {
    if (ctx && ctx.waitUntil) ctx.waitUntil(finish()); else await finish();
  }
}
const pool = {
  connect: () => currentPool().connect(),
  query: (...a) => currentPool().query(...a),
  end: () => (platform.isWorkers ? Promise.resolve() : (nodePool ? nodePool.end() : Promise.resolve())),
};

// Objects (not arrays, dates or buffers) are stored as JSON text, as before. Arrays are sent as PostgreSQL arrays (used with = ANY($n)).
const prepare = (params = []) => params.map((v) => (
  v !== null && typeof v === 'object' && !Array.isArray(v) && !(v instanceof Date) && !Buffer.isBuffer(v) ? JSON.stringify(v) : v));

// The app's existing code recognises duplicate keys by the error code 'ER_DUP_ENTRY'.
// PostgreSQL reports the same thing as SQLSTATE 23505; map it so the existing checks keep working.
function mapError(err) {
  if (err && err.code === '23505') { err.pgCode = err.code; err.code = 'ER_DUP_ENTRY'; }
  return err;
}

function wrap(res) {
  const rows = res.rows || [];
  const out = { rows, rowCount: res.command === 'SELECT' ? rows.length : res.rowCount };
  if (res.command === 'INSERT' && rows[0] && rows[0].id !== undefined) out.insertId = rows[0].id;
  return out;
}

const query = async (sql, params) => {
  try { return wrap(await currentPool().query(sql, prepare(params))); } catch (e) { throw mapError(e); }
};

// Runs fn(client) inside a transaction; everything is undone if fn throws.
async function tx(fn) {
  const conn = await currentPool().connect();
  const client = {
    query: async (sql, params) => {
      try { return wrap(await conn.query(sql, prepare(params))); } catch (e) { throw mapError(e); }
    },
  };
  try {
    await conn.query('BEGIN');
    const result = await fn(client);
    await conn.query('COMMIT');
    return result;
  } catch (err) {
    await conn.query('ROLLBACK').catch(() => {});
    throw err;
  } finally {
    conn.release();
  }
}

// JSON text columns
const json = (v, fallback) => {
  if (v === null || v === undefined || v === '') return fallback;
  if (typeof v !== 'string') return v;
  try { return JSON.parse(v); } catch (e) { return fallback; }
};

module.exports = { pool, query, tx, json, runWithRequestDb };
