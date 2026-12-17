// Turns the starter catalogue (products.js) and its photo list (images.json) into full product records, and checks them.
// Used by tools/catalog.js (npm run catalog:build) and backend/scripts/import-catalog.js (npm run catalog:import).
const fs = require('fs');
const path = require('path');
const { CATEGORIES } = require('./products');

const AGES = ['0-2', '3-5', '6-8', '9+'];
const AGE_TEXT = { '0-2': '0–2 years', '3-5': '3–5 years', '6-8': '6–8 years', '9+': '9+ years' };
const ARTS = { 'baby-toddler': 'rattle', 'learning-stem': 'blocks', 'building-construction': 'cube', 'dolls-pretend-play': 'pot', 'cars-rc': 'car', 'action-figures': 'robot', 'outdoor-ride-ons': 'scooter', 'games-puzzles': 'puzzle', 'soft-toys': 'bear', 'art-craft': 'crayons', 'musical-toys': 'guitar', 'gifts-activity': 'gift' };
// The illustration shown until a real photo is added: picked from the toy's name and type (first match wins),
// otherwise the category's drawing. Every name here is a drawing in src/lib/art.ts.
const ART_RULES = [
  [/rattle|teether|stacking rings/i, 'rattle'], [/speed cube|3x3|magnetic tiles|magnetic sticks/i, 'cube'], [/sewing|lacing/i, 'crayons'], [/sand|beach/i, 'ball'],
  [/robot|circuit|walkie|smartwatch|camera|tablet/i, 'robot'], [/dollhouse|tent|castle|pirate|barn|playset|space station/i, 'house'],
  [/dino|fossil/i, 'dino'], [/farm animal|sea animal|bath|boat|squirter|duck/i, 'duck'], [/teddy|bear/i, 'bear'], [/bunny|comforter|insect|bug/i, 'bunny'],
  [/dog|puppy|vet|wild animal|animal rescue/i, 'dog'], [/plush|elephant|lion|panda|\bcat\b|monkey|penguin|puppet|cushion|unicorn/i, 'bear'],
  [/doll|dress-up|salon|beauty|pram/i, 'doll'], [/kitchen|tea party|food|ice cream|fruit|cooking/i, 'pot'], [/doctor|ambulance|first aid|action figure|soldier|superhero/i, 'kit'],
  [/plane|airplane|helicopter/i, 'plane'], [/marble|block|brick|building|gear|nuts|construction set|construction kit|discs|architect|abacus|clock|letters|numbers|flash cards|tumbling tower/i, 'blocks'],
  [/train|track/i, 'train'], [/\bcars?\b|truck|tractor|vehicle|garage|excavator|fire engine|police/i, 'car'],
  [/microscope|chemistry|crystal|volcano|science|magnif|solar|binocular/i, 'flask'], [/puzzle|tangram|brain teaser/i, 'puzzle'],
  [/globe|night light|stars/i, 'star'], [/kite/i, 'kite'], [/bubble|ball|football|basketball|cricket|badminton|pool|water blaster|hopscotch|skipping/i, 'ball'],
  [/scooter|bike|tricycle|ride-on|walker/i, 'scooter'], [/drum|percussion|tambourine|maracas/i, 'drum'], [/guitar|ukulele/i, 'guitar'],
  [/keyboard|piano|activity table/i, 'piano'], [/xylophone|glockenspiel/i, 'xylo'], [/microphone|karaoke|recorder|harmonica|music box/i, 'mic'],
  [/speed cube|3x3|magnetic tiles|magnetic sticks/i, 'cube'], [/chess|ludo|snakes|domino|carrom|game|four in a row|cards?\b|spinning tops/i, 'dice'],
  [/paint|easel|watercolour|clay|dough|slime|bead|bracelet|palette/i, 'palette'], [/crayon|marker|pencil|colouring|sticker|origami|scissors|drawing|book|sewing|lacing/i, 'crayons'],
  [/rattle|teether|ring/i, 'rattle'], [/gift|surprise|favour|party|storage|fidget|magic/i, 'gift'],
];
const artFor = (name, sub, cat) => (ART_RULES.find(([re]) => re.test(name)) || ART_RULES.find(([re]) => re.test(sub)) || [null, ARTS[cat] || 'blocks'])[1];
const COLORS = ['pink', 'gold', 'teal', 'sky', 'mint', 'lav'];
const BADGE = (flags) => (flags.includes('N') ? 'New' : flags.includes('G') ? 'Gift idea' : '');

const slugify = (s) => String(s || '').toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '')
  .replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 80);
// a stable small number from a text (stock numbers that do not change between builds)
const hash = (s) => { let h = 2166136261; for (const ch of String(s)) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; };
const ageRange = (ages) => {
  const lo = { '0-2': 0, '3-5': 3, '6-8': 6, '9+': 9 }; const hi = { '0-2': 2, '3-5': 5, '6-8': 8, '9+': null };
  const a = lo[ages[0]]; const b = hi[ages[ages.length - 1]];
  return b === null ? `${a === 0 ? '0' : a}+ years` : `${a}–${b} years`;
};

function images() {
  const file = path.join(__dirname, 'images.json');
  if (!fs.existsSync(file)) return {};
  return JSON.parse(fs.readFileSync(file, 'utf8')).products || {};
}

function records() {
  const imgs = images();
  const out = [];
  CATEGORIES.forEach((cat, ci) => {
    cat.products.forEach(([code, name, sub, price, ages, description, features, extra, flags = ''], pi) => {
      const sku = `ZKC-${cat.code}-${code}`;
      const ageList = String(ages).split(',').map((a) => a.trim());
      const specs = [['Recommended age', ageRange(ageList)], ...Object.entries(extra || {})];
      const tags = [...new Set([sub.toLowerCase(), cat.name.toLowerCase(), ...ageList.map((a) => `ages ${a}`), ...(flags.includes('G') ? ['gift'] : [])])];
      out.push({
        sku, name, slug: slugify(name), category: cat.slug, categoryName: cat.name, subcategory: sub,
        price, compare_at: null, stock: 4 + (hash(sku) % 27), ages: ageList,
        description, features, specs, tags: tags.join(', '), badge: BADGE(flags), featured: flags.includes('F'),
        art: artFor(name, sub, cat.slug), color: COLORS[(ci + pi) % COLORS.length],
        seo_title: `${name} – ${sub} for ${ageRange(ageList)} | Zeekaboo`.slice(0, 160),
        seo_description: `${description} ${AGE_TEXT[ageList[0]] ? `For ${ageRange(ageList)}.` : ''} Delivered across Pakistan by Zeekaboo, Karachi.`.replace(/\s+/g, ' ').trim().slice(0, 320),
        images: imgs[sku] || [],
      });
    });
  });
  return out;
}

function categories() {
  return CATEGORIES.map((c, i) => ({ slug: c.slug, name: c.name, description: c.description, art: c.art, color: c.color, position: i }));
}

// Problems in the data (empty list = all good)
function check(list = records()) {
  const errors = [];
  const seen = { sku: new Set(), slug: new Set(), name: new Set() };
  for (const p of list) {
    for (const k of ['sku', 'slug', 'name']) {
      const v = p[k].toLowerCase();
      if (seen[k].has(v)) errors.push(`${p.sku}: ${k} "${p[k]}" is used twice`);
      seen[k].add(v);
    }
    if (!Number.isInteger(p.price) || p.price < 100 || p.price > 100000) errors.push(`${p.sku}: price ${p.price} looks wrong`);
    if (!p.ages.length || p.ages.some((a) => !AGES.includes(a))) errors.push(`${p.sku}: ages must be ${AGES.join(', ')}`);
    if (p.description.length < 40) errors.push(`${p.sku}: description is too short`);
    if (!Array.isArray(p.features) || p.features.length < 2) errors.push(`${p.sku}: needs at least 2 key features`);
    if (!p.subcategory) errors.push(`${p.sku}: subcategory missing`);
    for (const img of p.images) if (!img.small || !img.large || !img.alt) errors.push(`${p.sku}: photo entry needs small, large and alt`);
  }
  return errors;
}

module.exports = { records, categories, check, slugify };
