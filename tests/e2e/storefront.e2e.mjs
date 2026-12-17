// Browser tests of the storefront and admin panel (Playwright + Chromium) against a LOCAL test server.
//   npm run test:e2e        (needs the same setup as npm test: wrangler dev on 127.0.0.1:8787 + npm run test:mocks)
// Checks real customer journeys at phone, tablet and laptop widths, and fails on any browser console error –
// including Content-Security-Policy violations. Screenshots go to tests/e2e/screens/ (not committed).
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { BASE, ADMIN, waitForMail, uid } from '../support/client.mjs';

// Playwright: the project's own copy (npm i -D playwright) or one installed on the machine (found through NODE_PATH)
const { chromium } = createRequire(import.meta.url)('playwright');
const SHOTS = new URL('./screens/', import.meta.url).pathname;
const WIDTHS = { phone: { width: 390, height: 844 }, tablet: { width: 820, height: 1180 }, laptop: { width: 1366, height: 900 } };
let browser;
const errors = [];

before(async () => { await mkdir(SHOTS, { recursive: true }); browser = await chromium.launch(); });
after(async () => { await browser?.close(); });

async function page(size = 'laptop') {
  const ctx = await browser.newContext({ viewport: WIDTHS[size], extraHTTPHeaders: { 'CF-Connecting-IP': `10.9.${Math.floor(Math.random() * 250)}.${Math.floor(Math.random() * 250) + 1}` } });
  const p = await ctx.newPage();
  // Console errors fail the test. "Failed to load resource" is left to the response check below, because a page that
  // is meant to answer 404, or the admin's "am I logged in?" check (401), also prints it.
  p.on('console', (m) => { if (m.type() === 'error' && !/^Failed to load resource/.test(m.text())) errors.push(`${p.url()} → ${m.text()}`); });
  p.on('response', (r) => { const u = new URL(r.url()); if (r.status() >= 400 && u.origin === new URL(BASE).origin && r.request().resourceType() !== 'document' && !u.pathname.startsWith('/api/')) errors.push(`${u.pathname} answered ${r.status()}`); });
  p.on('pageerror', (e) => errors.push(`${p.url()} → ${e.message}`));
  return p;
}
const noErrors = (what) => { const e = errors.splice(0); assert.deepEqual(e, [], `${what}: browser console errors`); };

test('every page loads at phone, tablet and laptop widths without console or CSP errors', async () => {
  const paths = ['/', '/shop', '/shop?age=0-2', '/category/baby-toddler', '/category/baby-toddler?sub=bath-toys', '/product/bath-duck-trio', '/product/rainbow-stacking-rings', '/wishlist', '/about', '/contact', '/track-order', '/login', '/register', '/checkout', '/no-such-page'];
  for (const [size] of Object.entries(WIDTHS)) {
    const p = await page(size);
    for (const path of paths) {
      const r = await p.goto(BASE + path, { waitUntil: 'networkidle' });
      assert.equal(r.status(), path === '/no-such-page' ? 404 : 200, path);
      assert.ok(await p.locator('h1').first().isVisible(), `${path} (${size}) shows its heading`);
      const overflow = await p.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      assert.ok(overflow <= 1, `${path} (${size}) has no sideways scrolling (${overflow}px)`);
      if (['/', '/shop', '/product/bath-duck-trio', '/checkout'].includes(path)) await p.screenshot({ path: `${SHOTS}${size}${path.replace(/[/?=]+/g, '_') || '_home'}.png`, fullPage: path !== '/' });
    }
    await p.context().close();
  }
  noErrors('page tour');
});

test('shop filters update the address and the list; Show more adds toys', async () => {
  const p = await page('laptop');
  await p.goto(BASE + '/shop', { waitUntil: 'networkidle' });
  const all = Number((await p.locator('.rbar__n').textContent()).match(/\d+/)[0]);
  await p.getByLabel('Baby (0–2 yrs)').check();
  await p.waitForURL(/age=0-2/);
  await p.waitForFunction(() => !document.querySelector('.results__list[aria-busy="true"]'));
  const baby = Number((await p.locator('.rbar__n').textContent()).match(/\d+/)[0]);
  assert.ok(baby > 0 && baby <= all, `age filter narrows the list (${baby} of ${all})`);
  assert.ok(await p.getByRole('button', { name: /Remove filter: Baby/ }).isVisible(), 'active filter chip shown');
  await p.locator('.sortl select').selectOption('low');
  await p.waitForURL(/sort=low/);
  await p.goto(BASE + '/shop', { waitUntil: 'networkidle' });
  if (all > 24) {
    await p.getByRole('button', { name: 'Show more toys' }).click();
    await p.waitForFunction(() => document.querySelectorAll('.grid--shop .card').length > 24);
  }
  // phone: the filters open as a panel
  const m = await page('phone');
  await m.goto(BASE + '/shop', { waitUntil: 'networkidle' });
  await m.getByRole('button', { name: /^Filters/ }).click();
  await m.locator('#filters.on').waitFor({ timeout: 3000 }); // the filter panel opens on phones
  await m.keyboard.press('Escape');
  await m.waitForSelector('#filters:not(.on)', { state: 'attached' });
  await p.context().close(); await m.context().close();
  noErrors('shop filters');
});

async function addFirstToyToCart(p) {
  await p.goto(BASE + '/shop?stock=in', { waitUntil: 'networkidle' });
  await p.locator('.card__add:not([disabled])').first().click();
  await p.waitForFunction(() => JSON.parse(localStorage.getItem('zk-cart-v2') || '{"items":{}}').items && Object.keys(JSON.parse(localStorage.getItem('zk-cart-v2')).items).length > 0);
}
async function fillCheckout(p, email) {
  await p.locator('#c-first_name').fill('Test');
  await p.locator('#c-last_name').fill('Buyer');
  await p.locator('#c-email').fill(email);
  await p.locator('#c-phone').fill('03001234567');
  await p.locator('#c-area').fill('Gulshan');
  await p.locator('#c-street').fill('Street 1, near the park');
  await p.waitForSelector('.sum__grand');
}

test('cart → checkout with cash on delivery → order page, cart emptied', async () => {
  const p = await page('phone');
  await addFirstToyToCart(p);
  await p.getByRole('button', { name: /cart/i }).first().click();
  await p.waitForSelector('#cartpanel.on');
  await p.getByRole('link', { name: /Checkout/ }).click();
  await p.waitForURL(/\/checkout$/);
  // checks: an empty form is refused with messages
  await p.waitForSelector('.sum__grand');
  await p.getByLabel('Cash on Delivery').check();
  await p.getByRole('button', { name: 'Place order' }).click();
  assert.ok(await p.getByText('Please enter your first name').isVisible(), 'missing fields are explained');
  await fillCheckout(p, `e2e-${uid()}@example.com`);
  await p.getByRole('button', { name: 'Place order' }).click();
  await p.waitForURL(/\/order\/.+\?t=/);
  assert.ok(await p.getByRole('heading', { name: /Thank you, Test!/ }).isVisible(), 'thank-you banner');
  await p.waitForFunction(() => !location.search.includes('new=1'), null, { timeout: 5000 }); // removed, so a refresh does not say "Thank you" again
  const items = await p.evaluate(() => Object.keys(JSON.parse(localStorage.getItem('zk-cart-v2') || '{"items":{}}').items).length);
  assert.equal(items, 0, 'cart emptied');
  await p.screenshot({ path: SHOTS + 'phone_order.png', fullPage: true });
  await p.context().close();
  noErrors('cash on delivery checkout');
});

test('bank transfer: order page shows the accounts and accepts the transaction ID', async () => {
  const p = await page('laptop');
  await addFirstToyToCart(p);
  await p.goto(BASE + '/checkout', { waitUntil: 'networkidle' });
  await fillCheckout(p, `e2e-${uid()}@example.com`);
  const bank = p.getByLabel('Bank transfer');
  if (!(await bank.isEnabled())) { await p.context().close(); return; } // bank transfer not set up on this server
  await bank.check();
  await p.getByRole('button', { name: 'Place order' }).click();
  await p.waitForURL(/\/order\//);
  await p.getByLabel('Transaction ID').fill('E2E-' + uid());
  await p.getByRole('button', { name: 'Send payment details' }).click();
  await p.getByText('We received your payment details').waitFor();
  await p.context().close();
  noErrors('bank transfer');
});

test('online payment: cart is kept and the customer is sent to the PayFast hand-over page', async () => {
  const p = await page('laptop');
  await addFirstToyToCart(p);
  await p.goto(BASE + '/checkout', { waitUntil: 'networkidle' });
  await fillCheckout(p, `e2e-${uid()}@example.com`);
  const online = p.getByLabel('Online payment');
  if (!(await online.isEnabled())) { await p.context().close(); return; }
  await online.check();
  // the hand-over page posts on to the gateway at once; stop there and check it
  await p.route(/127\.0\.0\.1:4010|apps\.net\.pk/, (r) => r.fulfill({ status: 200, contentType: 'text/html', body: '<h1>gateway</h1>' }));
  await Promise.all([p.waitForURL(/\/pay\/payfast\/|gateway|4010/), p.getByRole('button', { name: /Continue to pay/ }).click()]);
  const pending = await p.evaluate(() => localStorage.getItem('zk-pending'));
  assert.ok(pending && JSON.parse(pending).number, 'order remembered until PayFast confirms');
  const items = await p.evaluate(() => Object.keys(JSON.parse(localStorage.getItem('zk-cart-v2')).items).length);
  assert.ok(items > 0, 'cart kept until the payment is confirmed');
  await p.context().close();
  errors.splice(0); // the gateway page itself is outside the shop
});

test('product page: photos, quantity, Buy now goes to checkout', async () => {
  const p = await page('tablet');
  await p.goto(BASE + '/shop?stock=in', { waitUntil: 'networkidle' });
  await p.locator('.card__name a').first().click();
  await p.waitForURL(/\/product\//);
  await p.getByRole('button', { name: 'One more' }).click();
  const viewer = p.getByRole('button', { name: /Open photo viewer/ });
  if (await viewer.count()) {
    await viewer.click();
    await p.getByRole('dialog', { name: 'Photo viewer' }).waitFor();
    await p.keyboard.press('Escape');
  }
  await p.getByRole('button', { name: 'Buy now' }).click();
  await p.waitForURL(/\/checkout$/);
  await p.waitForSelector('.sum__grand');
  await p.context().close();
  noErrors('product page');
});

test('account: sign up with the emailed code, see My account, log out', async () => {
  const p = await page('phone');
  const email = `e2e-${uid()}@example.com`;
  await p.goto(BASE + '/register', { waitUntil: 'networkidle' });
  await p.locator('#rName').fill('E2E Shopper');
  await p.locator('#rEmail').fill(email);
  await p.locator('#rPass').fill('e2e-password-123');
  await p.getByRole('button', { name: 'Create account' }).click();
  const codeBox = p.getByLabel('6-digit code');
  if (await codeBox.waitFor({ timeout: 8000 }).then(() => true, () => false)) {
    const mail = await waitForMail(email, /code/i);
    assert.ok(mail, 'code email arrived');
    await codeBox.fill(mail.text.match(/\b(\d{6})\b/)[1]);
    await p.getByRole('button', { name: 'Verify' }).click();
  }
  await p.waitForURL(/\/account/);
  await p.getByText('Hi,').waitFor();
  await p.goto(BASE + '/account?tab=addresses', { waitUntil: 'networkidle' });
  await p.locator('#aName').fill('E2E Shopper');
  await p.locator('#aPhone').fill('03001234567');
  await p.locator('#aAddr').fill('House 1, Street 2, Gulshan');
  await p.getByRole('button', { name: 'Add address' }).click();
  await p.locator('.addr').filter({ hasText: 'House 1, Street 2' }).waitFor();
  await p.getByRole('button', { name: 'Log out' }).click();
  await p.waitForURL(BASE + '/');
  await p.context().close();
  noErrors('account');
});

test('contact form sends a message', async () => {
  const p = await page('laptop');
  await p.goto(BASE + '/contact', { waitUntil: 'networkidle' });
  await p.locator('#ct-name').fill('E2E Visitor');
  await p.locator('#ct-email').fill(`e2e-${uid()}@example.com`);
  await p.locator('#ct-subject').fill('Question');
  await p.locator('#ct-message').fill('Do you deliver to Hyderabad on weekends?');
  await p.getByRole('button', { name: 'Send message' }).click();
  await p.getByText(/Your message has been sent/).waitFor();
  await p.context().close();
  noErrors('contact form');
});

test('admin panel: log in and open the main screens without console or CSP errors', async () => {
  const p = await page('laptop');
  await p.goto(BASE + '/admin/', { waitUntil: 'networkidle' });
  await p.locator('input[type=email]').fill(ADMIN.email);
  await p.locator('input[type=password]').fill(ADMIN.password);
  await p.locator('button[type=submit]').click();
  await p.waitForURL(/dashboard/);
  for (const page of ['orders', 'products', 'categories', 'brands', 'customers', 'settings']) {
    const r = await p.goto(`${BASE}/admin/${page}.html`, { waitUntil: 'networkidle' });
    assert.equal(r.status(), 200, page);
  }
  await p.screenshot({ path: SHOTS + 'admin_settings.png' });
  // Brands: add one from the form; the product form offers it and shows the new product-page fields
  const name = 'E2E Brand ' + uid();
  await p.goto(`${BASE}/admin/brands.html?edit=new`, { waitUntil: 'networkidle' });
  await p.locator('#bn').fill(name);
  await p.getByRole('button', { name: 'Save' }).click();
  await p.locator('td b', { hasText: name }).waitFor();
  await p.goto(`${BASE}/admin/product-edit.html`, { waitUntil: 'networkidle' });
  await p.locator('#pbr option', { hasText: name }).waitFor({ state: 'attached' });
  for (const id of ['#psub', '#pfe', '#psp', '#ptg']) assert.ok(await p.locator(id).isVisible(), `product form has ${id}`);
  await p.screenshot({ path: SHOTS + 'admin_product_form.png', fullPage: true });
  await p.context().close();
  noErrors('admin panel');
});

// ---------- Version 6 ----------
test('search suggestions: type, move with the arrow keys, Enter opens the toy', async () => {
  const p = await page('laptop');
  await p.goto(BASE + '/', { waitUntil: 'networkidle' });
  const box = p.getByRole('combobox', { name: 'Search toys' });
  await box.fill('teddy');
  const list = p.getByRole('listbox', { name: 'Search suggestions' });
  await list.waitFor();
  const first = list.getByRole('option').first();
  assert.match(await first.textContent(), /teddy/i);
  assert.ok(await list.getByRole('option', { name: /See all \d+ result/ }).isVisible(), '"See all results" at the end');
  await box.press('ArrowDown');
  assert.equal(await first.getAttribute('aria-selected'), 'true');
  await box.press('Enter');
  await p.waitForURL(/\/product\//);
  // Escape closes; nothing found shows a friendly note
  await p.goto(BASE + '/', { waitUntil: 'networkidle' });
  await box.fill('zzqqxx');
  await p.getByText(/No toys found for/).waitFor();
  await box.press('Escape');
  await p.waitForSelector('.sug.on', { state: 'detached' }).catch(() => {});
  assert.equal(await p.locator('.sug.on').count(), 0);
  await p.context().close();
  noErrors('search suggestions');
});

test('wish list: heart on a card, count in the header, wish list page, remove', async () => {
  const p = await page('phone');
  await p.goto(BASE + '/shop?stock=in', { waitUntil: 'networkidle' });
  const card = p.locator('.card').first();
  const name = (await card.locator('.card__name').textContent()).trim();
  await card.getByRole('button', { name: /Save .* to your wish list/ }).click();
  await p.getByText('Saved to your wish list').waitFor();
  await p.waitForSelector('.hdr__wish .hdr__count');
  assert.equal((await p.locator('.hdr__wish .hdr__count').textContent()).trim(), '1');
  await p.goto(BASE + '/wishlist', { waitUntil: 'networkidle' });
  await p.locator('.grid .card').first().waitFor();
  assert.equal((await p.locator('.grid .card .card__name').first().textContent()).trim(), name);
  await p.locator('.grid .card').first().getByRole('button', { name: /Remove .* from your wish list/ }).click();
  await p.getByRole('heading', { name: 'Your wish list is empty' }).waitFor();
  await p.context().close();
  noErrors('wish list');
});

test('product page: tabs, specifications, review form, recently viewed', async () => {
  const p = await page('laptop');
  await p.goto(BASE + '/product/rainbow-stacking-rings', { waitUntil: 'networkidle' });
  assert.ok(await p.getByText('Illustration · photo coming soon').isVisible(), 'a toy without a photo says so');
  await p.getByRole('tab', { name: 'Specifications' }).click();
  const table = p.getByRole('tabpanel', { name: 'Specifications' });
  assert.match(await table.textContent(), /SKU\s*ZKC-BT-01/);
  await p.getByRole('tab', { name: 'Specifications' }).press('ArrowRight');
  assert.equal(await p.getByRole('tab', { name: /Reviews/ }).getAttribute('aria-selected'), 'true', 'arrow keys move between tabs');
  await p.getByRole('button', { name: 'Write a review' }).click();
  await p.getByRole('button', { name: 'Send review' }).click();
  await p.getByText('Please choose 1 to 5 stars.').waitFor();
  await p.locator('.rvform__stars label').nth(4).click();
  await p.locator('#rv-name').fill('E2E Parent');
  await p.locator('#rv-text').fill('Lovely bright rings, my baby enjoys stacking them.');
  await p.getByRole('button', { name: 'Send review' }).click();
  await p.getByText(/Your review of Rainbow Stacking Rings has been sent/).waitFor();
  // a second toy shows the first one under "Recently viewed"
  await p.goto(BASE + '/product/wooden-shape-sorter-cube', { waitUntil: 'networkidle' });
  await p.getByRole('heading', { name: 'Recently viewed' }).waitFor();
  assert.ok(await p.locator('section[aria-labelledby="recentV"] .card__name', { hasText: 'Rainbow Stacking Rings' }).isVisible());
  // the link under the title opens the Reviews tab
  await p.locator('.pinfo__rating a').click();
  await p.waitForFunction(() => document.querySelector('#tab-reviews')?.getAttribute('aria-selected') === 'true');
  await p.context().close();
  noErrors('product page');
});

test('category menu (computers): resting on a category shows its types; a type opens the filtered list', async () => {
  const p = await page('laptop');
  await p.goto(BASE + '/', { waitUntil: 'networkidle' });
  await p.locator('.catbar__list a', { hasText: 'Baby & Toddler' }).hover();
  const panel = p.locator('.mega');
  await panel.waitFor();
  await panel.getByRole('link', { name: /Bath toys/ }).click();
  await p.waitForURL(/\/category\/baby-toddler\?sub=bath-toys/);
  assert.equal((await p.locator('h1').textContent()).trim(), 'Bath toys');
  assert.ok(await p.getByRole('button', { name: /Remove filter: Bath toys/ }).isVisible());
  await p.context().close();
  noErrors('category menu');
});
