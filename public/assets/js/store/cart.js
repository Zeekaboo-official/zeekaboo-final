/* Zeekaboo store – shopping cart: saved in the browser, quantity changes, the slide-out cart drawer. */
(function (Z) {
  'use strict';
  const { $, esc, rs } = Z;
  const CART_KEY = 'zk-cart-v2';
  Z.CART_KEY = CART_KEY;

  Z.state.cart = { items: {}, info: {} };
  try { const c = JSON.parse(localStorage.getItem(CART_KEY)); if (c && c.items) Z.state.cart = c; } catch (e) { /* private mode */ }

  const saveCart = () => { try { localStorage.setItem(CART_KEY, JSON.stringify(Z.state.cart)); } catch (e) { /* ignore */ } drawCart(); };
  const remember = (p) => { Z.state.cart.info[p.id] = { id: p.id, name: p.name, slug: p.slug, price: p.price, stock: p.stock, art: p.art, color: p.color, image: p.images && p.images[0] ? p.images[0].small : '' }; };
  const cartLines = () => Object.entries(Z.state.cart.items).map(([id, qty]) => ({ ...Z.state.cart.info[id], qty })).filter((l) => l.id && l.qty > 0);
  const cartCount = () => cartLines().reduce((s, l) => s + l.qty, 0);
  const cartSubtotal = () => cartLines().reduce((s, l) => s + l.price * l.qty, 0);

  function addToCart(p, qty = 1) {
    const cart = Z.state.cart;
    if (p.stock <= 0) return Z.toast('Sorry, this toy is out of stock');
    remember(p);
    const cur = cart.items[p.id] || 0;
    const next = Math.min(p.stock, 99, cur + qty);
    if (next === cur) return Z.toast(`Only ${p.stock} in stock`);
    cart.items[p.id] = next;
    saveCart();
    Z.toast(next < cur + qty ? `Added. Only ${p.stock} in stock` : 'Added to cart');
    bump();
  }
  function setQty(id, qty) {
    const cart = Z.state.cart;
    const info = cart.info[id];
    if (qty <= 0) delete cart.items[id];
    else cart.items[id] = Math.min(qty, info ? Math.max(info.stock, 1) : 99, 99);
    saveCart();
    window.dispatchEvent(new Event('zk-cart-changed'));
  }
  const clearCart = () => { Z.state.cart = { items: {}, info: {} }; saveCart(); };

  // Draws the cart drawer contents and the count on the cart icon
  function drawCart() {
    const lines = cartLines(); const n = cartCount(); const sub = cartSubtotal(); const free = Z.S.delivery.freeOver;
    const cc = $('#cartCount'); if (!cc) return;
    cc.textContent = n; cc.hidden = n === 0;
    $('#items').innerHTML = lines.length ? lines.map((x) => `<div class="it">${Z.thumb(x)}
      <div><b><a href="/p/${esc(x.slug)}" style="text-decoration:none">${esc(x.name)}</a></b><div class="qty"><button type="button" data-dec="${x.id}" aria-label="One less">−</button><span>${x.qty}</span><button type="button" data-inc="${x.id}" aria-label="One more">+</button></div></div>
      <div style="text-align:right"><div style="font-weight:800;white-space:nowrap">${rs(x.price * x.qty)}</div><button class="rm" type="button" data-rm="${x.id}">Remove</button></div></div>`).join('')
      : `<div class="done"><div class="m" data-mascot>${Z.state.mascot}</div><h3 style="font-size:24px">Your cart is empty</h3><p style="color:var(--soft);margin:0">Pick some lovely toys!</p><a class="btn pink" href="/shop">Shop toys</a></div>`;
    $('#df').innerHTML = lines.length ? `${free ? (sub < free ? `<div class="note">Add ${rs(free - sub)} more for free delivery!</div>` : '<div class="note">You get free delivery!</div>') : ''}
      <div class="row tot"><span>Subtotal</span><span>${rs(sub)}</span></div>
      <p style="margin:0;font-size:14px;color:var(--soft)">Delivery and discounts are worked out at checkout.</p>
      <a class="btn pink" href="/checkout">Checkout</a>
      <button class="linkbtn cont" type="button" data-close>Continue shopping</button>` : '';
  }
  let lastFocus = null;
  function openCart() { lastFocus = document.activeElement; drawCart(); $('#drawer').classList.add('on'); $('#drawer').removeAttribute('inert'); $('#drawer').setAttribute('aria-hidden', 'false'); $('#scrim').classList.add('on'); $('#drawer .x').focus(); }
  function closeCart() { const d = $('#drawer'); if (!d || !d.classList.contains('on')) return; d.classList.remove('on'); d.setAttribute('inert', ''); d.setAttribute('aria-hidden', 'true'); $('#scrim').classList.remove('on'); if (lastFocus) lastFocus.focus(); }
  function bump() { const b = $('#cartBtn'); if (b && b.animate) b.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.18)' }, { transform: 'scale(1)' }], { duration: 300 }); }

  // Keep carts in step between browser tabs
  window.addEventListener('storage', (e) => { if (e.key === CART_KEY) { try { Z.state.cart = JSON.parse(e.newValue) || { items: {}, info: {} }; } catch (err) { /* ignore */ } drawCart(); } });

  // ---- Card / online payments: the cart is kept until the payment is really confirmed ----
  // When an order is paid online the customer is sent to PayFast. The cart is NOT emptied then: if the payment fails or
  // is cancelled, the toys are still in the cart. The order is remembered here ("pending") and the cart is emptied only
  // once the shop's server says the order is paid (order page, or the check below on the next page view).
  const PENDING_KEY = 'zk-pending';
  const getPending = () => { try { const p = JSON.parse(localStorage.getItem(PENDING_KEY)); return p && Date.now() - p.at < 3 * 86400000 ? p : null; } catch (e) { return null; } };
  const setPending = (p) => { try { if (p) localStorage.setItem(PENDING_KEY, JSON.stringify({ ...p, at: Date.now() })); else localStorage.removeItem(PENDING_KEY); } catch (e) { /* private mode */ } };
  const cartSig = () => JSON.stringify(Object.entries(Z.state.cart.items).sort());
  // order finished (paid online, or placed with cash on delivery / bank transfer): empty the cart once
  function orderDone(number) { const p = getPending(); if (p && p.number === number) { if (p.sig === cartSig()) clearCart(); setPending(null); drawCart(); } }
  async function checkPending() {
    const p = getPending(); if (!p) { try { localStorage.removeItem(PENDING_KEY); } catch (e) { /* ignore */ } return; }
    try {
      const t = new URL(p.next, location.origin).searchParams.get('t') || '';
      const r = await Z.api(`/orders/${encodeURIComponent(p.number)}?t=${encodeURIComponent(t)}`);
      if (r.order.payment_status === 'paid') orderDone(p.number);
      else if (r.order.status === 'cancelled') setPending(null);
    } catch (e) { /* offline: try again on the next page */ }
  }

  Object.assign(Z, { saveCart, remember, cartLines, cartCount, cartSubtotal, addToCart, setQty, clearCart, drawCart, openCart, closeCart, bump, getPending, setPending, cartSig, orderDone, checkPending });
})(window.ZKS);
