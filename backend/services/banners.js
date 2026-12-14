// Home page banner slides (banners table). Edited in Admin → Settings → Home page slides.
const { query, tx } = require('../db');
const { str } = require('../utils/helpers');

const THEMES = ['aqua', 'pink', 'gold', 'lav'];
const ARTS = ['mascot', 'sale', 'gift', 'store'];
const shape = (b) => ({ id: b.id, theme: b.theme, tag: b.tag, title: b.title, highlight: b.highlight, text: b.text, button: b.button, link: b.link, sticker: b.sticker, art: b.art, image: b.image });

async function listBanners({ all = false } = {}) {
  const r = await query(`SELECT * FROM banners ${all ? '' : 'WHERE active = TRUE'} ORDER BY position, id`);
  return r.rows.map(shape);
}

function clean(s) {
  const link = str(s.link, 200);
  const image = str(s.image, 300);
  return {
    theme: THEMES.includes(s.theme) ? s.theme : 'aqua', tag: str(s.tag, 40), title: str(s.title, 40), highlight: str(s.highlight, 40),
    text: str(s.text, 200), button: str(s.button, 30), link: link.startsWith('/') && !link.startsWith('//') ? link : '/shop',
    sticker: str(s.sticker, 30), art: ARTS.includes(s.art) ? s.art : 'mascot',
    image: image === '' || /^\/(uploads|media)\/[\w\-./]+$/.test(image) ? image : '',
  };
}

// Replaces all slides with the list from the admin panel (max 6), in the given order
async function replaceBanners(list) {
  const slides = (Array.isArray(list) ? list : []).slice(0, 6).map(clean);
  await tx(async (c) => {
    await c.query('DELETE FROM banners');
    for (const [i, s] of slides.entries()) {
      await c.query(`INSERT INTO banners(position, theme, tag, title, highlight, text, button, link, sticker, art, image, active)
        VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,TRUE)`, [i, s.theme, s.tag, s.title, s.highlight, s.text, s.button, s.link, s.sticker, s.art, s.image]);
    }
  });
  return listBanners();
}

module.exports = { listBanners, replaceBanners, clean };
