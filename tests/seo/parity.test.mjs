// Search-engine parity: the running site must give search engines everything the site before the redesign gave
// (tests/baseline/seo-baseline.json): same status codes and redirects, same canonical addresses and robots rules,
// the same Open Graph tags and structured-data types, and a title/description on every indexable page.
// The page wording may change; anything that is intentionally different is listed in ALLOWED with the reason.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { capture } from './capture.mjs';
import { BASE } from '../support/client.mjs';

const baseline = JSON.parse(await readFile(new URL('../baseline/seo-baseline.json', import.meta.url), 'utf8'));
const strip = (u) => (u || '').replace(baseline.base, '').replace(BASE, '');
// Live numbers in the wording ("Shop 20 baby & toddler…") follow the shop's data, not the SEO rules
const counts = (t) => (t || '').replace(/\b\d+\b/g, '#');

// path → fields allowed to differ (with why). Keep this short.
const ALLOWED = {
  // The old page only had the shop's generic title ("Zeekaboo"); it now says what the page is.
  '/track-order': ['title'],
};
// The old site built its headings with JavaScript, so search engines saw no <h1> in the HTML; the new storefront renders
// on the server and must have one. Set SEO_EXPECT_SERVER_HTML=0 only to run this file against the old site.
const EXPECT_SERVER_HTML = process.env.SEO_EXPECT_SERVER_HTML !== '0';

for (const old of baseline.pages) {
  test(`SEO parity ${old.path}`, async () => {
    const now = await capture(old.path);
    const skip = new Set(ALLOWED[old.path] || []);
    assert.equal(now.status, old.status, 'status code');
    if (old.location) assert.equal(strip(now.location), strip(old.location), 'redirect target');
    if (old.path === '/sitemap.xml') assert.ok(now.urls >= old.urls, 'sitemap lists at least as many addresses');
    // every address search engines were kept out of is still kept out (new private pages may be added)
    if (old.path === '/robots.txt') {
      const lines = (t) => strip(t).split('\n').map((x) => x.trim()).filter(Boolean);
      const nowLines = lines(now.body);
      for (const l of lines(old.body)) assert.ok(nowLines.includes(l), `robots.txt still has: ${l}`);
    }
    if (old.status !== 200 || !('title' in old)) {
      if (old.robots && /noindex/.test(old.robots)) assert.match(now.robots || '', /noindex/, 'error pages stay out of search results');
      return;
    }
    const indexable = !/noindex/.test(old.robots || '');
    if (!skip.has('robots')) {
      if (indexable) assert.ok(!/noindex/.test(now.robots || ''), 'page stays indexable');
      else assert.match(now.robots || '', /noindex/, 'page stays out of search results');
    }
    if (!skip.has('canonical')) assert.equal(strip(now.canonical), strip(old.canonical), 'canonical address');
    if (indexable) {
      assert.ok(now.title && now.title.length > 3, 'has a title');
      if (!skip.has('title')) assert.equal(now.title, old.title, 'title');
      if (old.description && !skip.has('description')) assert.equal(counts(now.description), counts(old.description), 'meta description');
      for (const k of Object.keys(old.og || {})) {
        if (skip.has(k)) continue;
        assert.ok(now.og && now.og[k], `${k} present`);
        if (k !== 'og:image') assert.equal(counts(strip(now.og[k])), counts(strip(old.og[k])), k);
      }
      for (const type of old.jsonld || []) assert.ok((now.jsonld || []).includes(type), `structured data ${type}`);
      assert.ok(!(now.jsonld || []).includes('INVALID-JSON'), 'structured data is valid JSON');
      if (EXPECT_SERVER_HTML && !skip.has('h1')) assert.ok(now.h1, 'page has a main heading in the HTML (not only after JavaScript runs)');
    }
  });
}
