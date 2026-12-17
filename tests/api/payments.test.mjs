// Online payment (PayFast) against the local PayFast stand-in (tests/support/mocks.mjs).
// The real PayFast sandbox and live gateway still have to be checked by hand with real merchant details (README).
import { test, before } from 'node:test';
import assert from 'node:assert/strict';
import { Client, MOCK_API, customer, inStockProduct, mockAvailable, payfastHash, uid } from '../support/client.mjs';

const c = new Client();
let boot;
let ready = false;

async function onlineOrder() {
  const p = await inStockProduct(c);
  const r = await c.post('/api/orders', { customer: customer(), items: [{ id: p.id, qty: 1 }], payment_option: 'online' });
  assert.equal(r.status, 201, JSON.stringify(r.data));
  assert.match(r.data.next, /^\/pay\/payfast\//);
  return r.data;
}
const view = async (o) => (await c.get(`/api/orders/${o.number}?t=${o.token}`)).data.order;
const form = (fields) => new URLSearchParams(fields);

before(async () => {
  boot = (await c.get('/api/boot')).data;
  ready = boot.paymentMethods.includes('payfast') && await mockAvailable();
});

test('online payment is offered when PayFast is set up', (t) => {
  if (!ready) return t.skip('PayFast test settings or mocks not running (tests/README.md)');
  const opt = boot.paymentOptions.find((x) => x.id === 'online');
  assert.ok(opt && opt.available);
});

test('payment page gets a token and posts the customer to PayFast', async (t) => {
  if (!ready) return t.skip('PayFast not set up for tests');
  const o = await onlineOrder();
  const res = await c.raw('GET', o.next);
  assert.equal(res.status, 200);
  const html = await res.text();
  assert.match(html, /<form id="autosubmit" method="post" action="http:\/\/127\.0\.0\.1:4010\/Ecommerce\/api\/Transaction\/PostTransaction"/);
  assert.match(html, new RegExp(`name="TOKEN" value="test-token-${o.number}"`));
  assert.match(html, new RegExp(`name="BASKET_ID" value="${o.number}"`));
  assert.match(html, /name="SUCCESS_URL" value="[^"]*\/pay\/payfast\/return"/);
  assert.match(res.headers.get('cache-control') || '', /no-store/);
  const tokens = await (await fetch(`${MOCK_API}/payfast/tokens`)).json();
  assert.ok(tokens.some((x) => x.BASKET_ID === o.number), 'PayFast was asked for a token');
  assert.equal((await c.raw('GET', `/pay/payfast/${o.number}?t=wrong`)).status, 404, 'needs the private link code');
  const before = await view(o);
  assert.equal(before.payment_status, 'unpaid');
});

test('signed success from PayFast (IPN) marks the order paid, once', async (t) => {
  if (!ready) return t.skip('PayFast not set up for tests');
  const o = await onlineOrder();
  const order = await view(o);
  const msg = { basket_id: o.number, err_code: '000', err_msg: 'Success', transaction_id: 'T' + uid(), transaction_amount: String(order.total), validation_hash: payfastHash(o.number, '000') };
  const r = await c.post('/pay/payfast/ipn', form(msg));
  assert.equal(r.status, 200);
  assert.equal(r.data.valid, true);
  const paid = await view(o);
  assert.equal(paid.payment_status, 'paid');
  assert.equal(paid.status, 'confirmed', 'paid online orders are confirmed');
  assert.equal((await c.post('/pay/payfast/ipn', form(msg))).status, 200, 'repeat message is accepted harmlessly');
  const again = await c.raw('GET', o.next);
  assert.equal(again.status, 302, 'a paid order does not go to PayFast again');
});

test('a message with a wrong signature changes nothing', async (t) => {
  if (!ready) return t.skip('PayFast not set up for tests');
  const o = await onlineOrder();
  const r = await c.post('/pay/payfast/ipn', form({ basket_id: o.number, err_code: '000', validation_hash: 'a'.repeat(64) }));
  assert.equal(r.status, 400);
  assert.equal((await view(o)).payment_status, 'unpaid');
  const ret = await c.raw('GET', `/pay/payfast/return?basket_id=${o.number}&err_code=000&validation_hash=${'b'.repeat(64)}`);
  assert.equal(ret.status, 302);
  assert.match(ret.headers.get('location'), /\/track-order\?payment=unverified/);
  assert.equal((await view(o)).payment_status, 'unpaid');
});

test('a paid amount different from the order total is not accepted', async (t) => {
  if (!ready) return t.skip('PayFast not set up for tests');
  const o = await onlineOrder();
  await c.post('/pay/payfast/ipn', form({ basket_id: o.number, err_code: '000', transaction_amount: '1', validation_hash: payfastHash(o.number, '000') }));
  assert.equal((await view(o)).payment_status, 'failed');
});

test('customer returns from PayFast: success and failure', async (t) => {
  if (!ready) return t.skip('PayFast not set up for tests');
  const ok = await onlineOrder();
  const r1 = await c.raw('GET', `/pay/payfast/return?basket_id=${ok.number}&err_code=000&transaction_id=T${uid()}&validation_hash=${payfastHash(ok.number, '000')}`);
  assert.equal(r1.status, 302);
  assert.equal(r1.headers.get('location'), `/order/${ok.number}?t=${encodeURIComponent(ok.token)}&pay=ok`);
  assert.equal((await view(ok)).payment_status, 'paid');
  const bad = await onlineOrder();
  const r2 = await c.raw('POST', '/pay/payfast/return', { body: form({ basket_id: bad.number, err_code: '97', err_msg: 'Declined', validation_hash: payfastHash(bad.number, '97') }) });
  assert.equal(r2.status, 302);
  assert.match(r2.headers.get('location'), /&pay=fail$/);
  assert.equal((await view(bad)).payment_status, 'failed');
});

test('gateway down: the order is kept and the customer can try again', async (t) => {
  if (!ready) return t.skip('PayFast not set up for tests');
  const o = await onlineOrder();
  await fetch(`${MOCK_API}/payfast/down?on=1`, { method: 'POST' });
  try {
    const r = await c.raw('GET', o.next);
    assert.equal(r.status, 502);
    const html = await r.text();
    assert.match(html, /could not reach the payment gateway/);
    assert.ok(html.includes(`/pay/payfast/${o.number}?t=`), 'try-again link');
  } finally {
    await fetch(`${MOCK_API}/payfast/down?on=0`, { method: 'POST' });
  }
  assert.equal((await view(o)).payment_status, 'unpaid', 'order kept');
  assert.equal((await c.raw('GET', o.next)).status, 200, 'works again once the gateway is back');
});
