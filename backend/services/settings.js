// Store settings (name, contact details, delivery, payments, SEO…) kept as one JSON document in the settings table.
const { query, json } = require('../db');

const DEFAULTS = {
  storeName: 'Zeekaboo',
  tagline: 'Everything kids love',
  whatsapp: '',            // e.g. 923001234567 (no + or spaces)
  phone: '',
  email: '',
  address: 'KDA Market, Gulshan-e-Iqbal, Karachi',
  mapsQuery: 'KDA Market Gulshan-e-Iqbal Karachi',
  hours: '',
  announcements: [],
  social: { instagram: '', facebook: '', tiktok: '', youtube: '' }, // full https:// links; empty = icon not shown
  delivery: { karachiFee: 200, otherFee: 300, freeOver: 5000, karachiDays: '1–2 days', otherDays: '3–5 working days' },
  cities: ['Karachi', 'Lahore', 'Islamabad', 'Rawalpindi', 'Faisalabad', 'Multan', 'Hyderabad', 'Peshawar', 'Quetta', 'Sialkot', 'Gujranwala', 'Other'],
  payments: { cod: true, bank: true, payfast: true },
  bankAccounts: '',        // shown to customers who choose bank / wallet transfer
  seo: { title: 'Zeekaboo | Toys, games and gifts in Pakistan', description: '' },
  lowStockAlert: 3,
  // Home page "Play, explore & discover" videos (Admin → Settings → Videos). Each: { title, kind: 'youtube'|'file', src, poster }.
  // Only the owner's own or authorised videos. Empty = the section is not shown.
  videos: [],
  // Home page numbers section (Admin → Settings → "Numbers section"). Off until the owner confirms real figures.
  stats: {
    enabled: false, // true = show the figures below instead of the automatic ones
    hidden: false,  // true = no numbers section on the home page
    title: 'Zeekaboo in numbers',
    items: [
      { value: '2,500+', label: 'Happy Orders', text: 'Toys and gifts delivered to families across Pakistan.' },
      { value: '500+', label: 'Toys & Products', text: 'From baby toys to games, puzzles and ride-ons.' },
    ],
  },
};

let cache = null;
let cachedAt = 0;
const TTL = 10000;

function merge(base, over) {
  if (Array.isArray(base) || typeof base !== 'object' || base === null) return over === undefined ? base : over;
  const out = { ...base };
  for (const k of Object.keys(over || {})) out[k] = merge(base[k], over[k]);
  return out;
}

async function getSettings() {
  if (cache && Date.now() - cachedAt < TTL) return cache;
  const r = await query("SELECT value FROM settings WHERE name='store'");
  const saved = r.rows[0] ? json(r.rows[0].value, {}) : {};
  delete saved.slides; // banners live in their own table
  cache = merge(DEFAULTS, saved);
  cachedAt = Date.now();
  return cache;
}

async function saveSettings(next) {
  const merged = merge(DEFAULTS, next);
  delete merged.slides;
  await query("INSERT INTO settings(name, value, updated_at) VALUES('store', $1, NOW()) ON CONFLICT (name) DO UPDATE SET value=EXCLUDED.value, updated_at=NOW()", [JSON.stringify(merged)]);
  cache = merged;
  cachedAt = Date.now();
  return merged;
}

module.exports = { getSettings, saveSettings, DEFAULTS };
