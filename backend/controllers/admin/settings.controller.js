// Admin: store settings, home page slides (banners) and slide photo uploads.
const config = require('../../config');
const { getSettings, saveSettings } = require('../../services/settings');
const banners = require('../../services/banners');
const payments = require('../../services/payments');
const storage = require('../../services/storage');
const { str, int, isEmail } = require('../../utils/helpers');
const { HttpError } = require('../../utils/errors');

exports.get = async (req, res) => {
  const s = await getSettings();
  res.json({
    settings: { ...s, slides: await banners.listBanners({ all: true }) },
    payfastConfigured: config.payfast.enabled, payfastMode: config.payfast.mode, paymentStatus: payments.status(s),
    emailConfigured: config.smtp.enabled, whatsappConfigured: config.whatsapp.enabled, storage: config.storage.driver,
  });
};

// Videos: one per line "Title | link | poster picture link (optional)". Link = a YouTube link (watch, youtu.be, shorts)
// or an https:// link to an .mp4 / .webm file.
function parseVideos(v) {
  const lines = Array.isArray(v) ? v : String(v || '').split('\n');
  return lines.map((l) => (typeof l === 'string' ? l.split('|').map((x) => x.trim()) : [l.title, l.src, l.poster])).filter((p) => p[1] || p[0]).slice(0, 12).map((p, i) => {
    const title = str(p[0], 80); const link = str(p[1], 300); const poster = str(p[2], 300);
    if (!link) throw new HttpError(`Video ${i + 1}: add the video link after the title (Title | link).`);
    const yt = link.match(/^https:\/\/(?:www\.|m\.)?(?:youtube\.com\/(?:watch\?(?:.*&)?v=|shorts\/|embed\/)|youtu\.be\/)([A-Za-z0-9_-]{11})/);
    if (poster && !/^(https:\/\/[^\s"'<>]+|\/uploads\/[^\s"'<>]+)$/.test(poster)) throw new HttpError(`Video ${i + 1}: the poster picture link must start with https://`);
    if (yt) return { title, kind: 'youtube', src: yt[1], poster };
    if (/^(https:\/\/[^\s"'<>]+|\/uploads\/[^\s"'<>]+)\.(mp4|webm)(\?[^\s"'<>]*)?$/i.test(link)) return { title, kind: 'file', src: link, poster };
    throw new HttpError(`Video ${i + 1}: use a YouTube link or an https:// link to an .mp4 or .webm file.`);
  });
}

const textList = (v, max) => (Array.isArray(v) ? v : String(v || '').split('\n')).map((x) => str(x, max)).filter(Boolean);
const url = (v) => { const u = str(v, 200); if (!u) return ''; if (!/^https:\/\/[^\s"'<>]+$/.test(u)) throw new HttpError('Social links must start with https://'); return u; };

exports.save = async (req, res) => {
  const b = req.body || {};
  const cur = await getSettings();
  const wa = str(b.whatsapp, 20).replace(/\D/g, '');
  const email = str(b.email ?? cur.email, 120);
  if (email && !isEmail(email)) throw new HttpError('Enter a valid store email.');
  const cities = b.cities !== undefined ? textList(b.cities, 40).slice(0, 100) : cur.cities;
  if (!cities.length) throw new HttpError('Add at least one city.');
  const next = {
    ...cur,
    storeName: str(b.storeName ?? cur.storeName, 60) || 'Zeekaboo', tagline: str(b.tagline ?? cur.tagline, 80),
    whatsapp: wa.startsWith('03') ? '92' + wa.slice(1) : wa,
    phone: str(b.phone ?? cur.phone, 30), email,
    address: str(b.address ?? cur.address, 200), mapsQuery: str(b.mapsQuery ?? cur.mapsQuery, 200), hours: str(b.hours ?? cur.hours, 120),
    announcements: b.announcements !== undefined ? textList(b.announcements, 120).slice(0, 10) : cur.announcements,
    social: { instagram: url(b.social?.instagram ?? cur.social.instagram), facebook: url(b.social?.facebook ?? cur.social.facebook), tiktok: url(b.social?.tiktok ?? cur.social.tiktok), youtube: url(b.social?.youtube ?? cur.social.youtube) },
    delivery: {
      karachiFee: Math.max(0, int(b.delivery?.karachiFee ?? cur.delivery.karachiFee)),
      otherFee: Math.max(0, int(b.delivery?.otherFee ?? cur.delivery.otherFee)),
      freeOver: Math.max(0, int(b.delivery?.freeOver ?? cur.delivery.freeOver)),
      karachiDays: str(b.delivery?.karachiDays ?? cur.delivery.karachiDays, 40),
      otherDays: str(b.delivery?.otherDays ?? cur.delivery.otherDays, 40),
    },
    cities,
    payments: b.payments ? { cod: Boolean(b.payments.cod), bank: Boolean(b.payments.bank), payfast: Boolean(b.payments.payfast) } : cur.payments,
    bankAccounts: str(b.bankAccounts ?? cur.bankAccounts, 2000),
    seo: { title: str(b.seo?.title ?? cur.seo.title, 70), description: str(b.seo?.description ?? cur.seo.description, 170) },
    lowStockAlert: Math.max(0, int(b.lowStockAlert ?? cur.lowStockAlert)),
    videos: b.videos !== undefined ? parseVideos(b.videos) : cur.videos,
    stats: b.stats ? {
      enabled: Boolean(b.stats.enabled),
      hidden: Boolean(b.stats.hidden),
      title: str(b.stats.title, 60),
      items: (Array.isArray(b.stats.items) ? b.stats.items : []).slice(0, 2).map((x) => ({ value: str(x && x.value, 12), label: str(x && x.label, 40), text: str(x && x.text, 120) })),
    } : cur.stats,
  };
  if (next.stats.enabled && !next.stats.items.some((x) => x.value)) throw new HttpError('Enter at least one number for the numbers section, or switch it off.');
  const saved = await saveSettings(next);
  const slides = Array.isArray(b.slides) ? await banners.replaceBanners(b.slides) : await banners.listBanners({ all: true });
  res.json({ settings: { ...saved, slides } });
};

// Photo for a home page slide
exports.uploadBanner = async (req, res) => {
  if (!req.file) throw new HttpError('Choose an image.');
  const saved = await storage.saveImage(req.file.buffer, 'banners');
  res.json({ url: saved.large });
};
