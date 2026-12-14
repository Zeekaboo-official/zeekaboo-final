/* Zeekaboo store – page frame shared by every store page. It puts the components together in this order:
     #chrome : announcement bar (components/announcement-bar.js) + header (components/header.js)
               + category menu (components/category-menu.js)
     #app    : the page content (assets/js/store/pages/…)
     #foot   : WhatsApp band + footer + floating WhatsApp button (components/footer.js),
               cart drawer (components/cart-drawer.js) and the toast message (below).
   To move or remove a component, change chrome() here. */
(function (Z) {
  'use strict';
  const { $ } = Z;

  function chrome() {
    const S = Z.S; const CATS = Z.CATS; const LOGO = Z.LOGO;
    // ---------- announcement bar + header + category menu ----------
    $('#chrome').innerHTML = `${Z.ui.announcementBar(S)}${Z.ui.header(S, LOGO)}`;
    $('#catNav').innerHTML = Z.ui.categoryMenu(CATS);
    Z.ui.bindCategoryMenu();
    // ---------- search bar ----------
    $('#searchForm').addEventListener('submit', (e) => { e.preventDefault(); const q = $('#q').value.trim(); Z.go(q ? '/search?q=' + encodeURIComponent(q) : '/shop'); });
    $('#cartBtn').addEventListener('click', Z.openCart);

    // ---------- WhatsApp band + footer + cart drawer + toast ----------
    $('#foot').innerHTML = `${Z.ui.whatsappBand()}${Z.ui.footer(S, CATS, LOGO)}${Z.ui.cartDrawer()}
    <div class="toast" id="toast" role="status"></div>`;
    Z.ui.bindCartDrawer();
    Z.drawCart();
  }

  // Short message at the bottom of the screen ("Added to cart" etc.)
  let toastT;
  function toast(t) { const el = $('#toast'); el.textContent = t; el.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => el.classList.remove('on'), 2200); }

  Object.assign(Z, { chrome, toast });
})(window.ZKS);
