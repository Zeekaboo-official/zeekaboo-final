/* Component: cart drawer – the panel that slides in from the side when the cart button is pressed.
   Its contents (items, totals, checkout button) are drawn by cart.js (drawCart). Style: assets/css/store/cart.css */
(function (Z) {
  'use strict';
  const { $ } = Z;
  Z.ui = Z.ui || {};

  Z.ui.cartDrawer = function cartDrawer() {
    return `
    <div class="scrim" id="scrim"></div>
    <aside class="drawer" id="drawer" aria-label="Shopping cart" aria-hidden="true" inert>
      <div class="dh"><h2>Your cart</h2><button class="x" type="button" data-close aria-label="Close cart">×</button></div>
      <div class="items" id="items"></div><div class="df" id="df"></div>
    </aside>`;
  };

  // Buttons inside the drawer: close, +, −, remove
  Z.ui.bindCartDrawer = function bindCartDrawer() {
    $('#scrim').addEventListener('click', Z.closeCart);
    $('#drawer').addEventListener('click', (e) => {
      const b = e.target.closest('button,a'); if (!b) return;
      const cart = Z.state.cart;
      if (b.hasAttribute('data-close')) Z.closeCart();
      if (b.dataset.inc) Z.setQty(b.dataset.inc, (cart.items[b.dataset.inc] || 0) + 1);
      if (b.dataset.dec) Z.setQty(b.dataset.dec, (cart.items[b.dataset.dec] || 0) - 1);
      if (b.dataset.rm) Z.setQty(b.dataset.rm, 0);
      if (b.tagName === 'A') Z.closeCart();
    });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape') Z.closeCart(); });
  };
})(window.ZKS);
