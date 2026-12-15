/* Component: header – Menu button (opens components/menu-drawer.js), logo, search box, round buttons (from site-config.js → headerButtons) and the cart button.
   The category menu below it is components/category-menu.js. Style: assets/css/store/header.css */
(function (Z) {
  'use strict';
  const { esc, ICON } = Z;
  Z.ui = Z.ui || {};
  Z.ui.header = function header(S, LOGO) {
    const SITE = window.ZK_SITE;
    const buttons = SITE.headerButtons.map((b) => `
          <a class="ibtn" href="${b.href}" aria-label="${esc(b.label)}" style="--ic:${b.color}">${ICON[b.icon] || ''}</a>`).join('');
    return `
    <header>
      <div class="wrap hd">
        <button class="mbtn" id="menuBtn" type="button" aria-label="Open shop menu" aria-haspopup="dialog" aria-expanded="false" aria-controls="mdrawer">${ICON.menu}<span>Menu</span></button>
        <a class="logo-link" href="/" aria-label="${esc(S.storeName)} home">${LOGO}</a>
        <form class="search" role="search" id="searchForm"><label class="sr" for="q">Search toys</label>
          <input id="q" name="q" type="search" placeholder="${esc(SITE.searchPlaceholder)}" autocomplete="off">
          <button class="sgo" type="submit" aria-label="Search">${ICON.search}</button>
        </form>
        <div class="icons">${buttons}
          <button class="ibtn" id="cartBtn" type="button" aria-label="Open cart" style="--ic:var(--teal)">${ICON.bag}<span class="count" id="cartCount" hidden>0</span></button>
        </div>
      </div>
      <div class="navband"><div class="catscroll" id="catScroll">
        <button class="cbtn prev" type="button" id="catPrev" aria-label="Scroll categories left"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#2A1650" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg></button>
        <nav class="cats" id="catNav" aria-label="Categories"></nav>
        <button class="cbtn next" type="button" id="catNext" aria-label="Scroll categories right"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#2A1650" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg></button>
      </div></div>
    </header>`;
  };
})(window.ZKS);
