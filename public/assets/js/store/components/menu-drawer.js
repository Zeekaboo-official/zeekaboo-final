/* Component: shop menu – the "Menu" button left of the logo opens this panel from the left side (laptop and phone).
   It lists every category from the admin panel; each category opens to show the age groups that have toys in it
   (these are links to the category page filtered by age, e.g. /c/soft-toys?age=0-2). Below that: shop by age,
   offers and help links. Style: assets/css/store/header.css (.mdrawer …) */
(function (Z) {
  'use strict';
  const { $, esc, TINT, C, art, AGES } = Z;
  Z.ui = Z.ui || {};

  const AGE_NAME = { '0-2': 'Baby · 0–2 years', '3-5': 'Toddler · 3–5 years', '6-8': 'Kids · 6–8 years', '9+': 'Big kids · 9+ years' };
  const chev = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg>';

  Z.ui.menuDrawer = function menuDrawer(S, CATS, LOGO) {
    const all = window.ZK_SITE.allToysLink;
    const cat = (c, i) => {
      const subs = (c.ages || []);
      const icon = `<span class="mi" style="background:${TINT[c.color] || TINT.pink}">${art(c.art, c.color)}</span>`;
      return `<li class="mcat">
        <div class="mrow" data-slug="${esc(c.slug)}"><a href="/c/${esc(c.slug)}">${icon}<span class="mn">${esc(c.name)}</span>${c.count ? `<span class="mc">${c.count}</span>` : ''}</a>
        ${subs.length ? `<button class="mx" type="button" aria-expanded="false" aria-controls="msub${i}" aria-label="Show age groups in ${esc(c.name)}">${chev}</button>` : ''}</div>
        ${subs.length ? `<ul class="msub" id="msub${i}" hidden><li><a href="/c/${esc(c.slug)}">All ${esc(c.name)}</a></li>${subs.map((a) => `<li><a href="/c/${esc(c.slug)}?age=${encodeURIComponent(a)}">${esc(AGE_NAME[a] || a + ' years')}</a></li>`).join('')}</ul>` : ''}
      </li>`;
    };
    const link = (href, label, ext) => `<li><a href="${esc(href)}"${ext ? ' target="_blank" rel="noopener"' : ''}>${esc(label)}</a></li>`;
    return `
    <div class="scrim" id="mscrim"></div>
    <aside class="mdrawer" id="mdrawer" aria-label="Shop menu" aria-hidden="true" inert>
      <div class="mhd"><a class="mlogo" href="/" aria-label="${esc(S.storeName)} home">${LOGO}</a><button class="x" type="button" id="mclose" aria-label="Close menu">×</button></div>
      <div class="mbody">
        <h2 class="mh">Shop by category</h2>
        <ul class="mlist">
          <li class="mcat"><div class="mrow"><a href="/shop"><span class="mi" style="background:${TINT.ink}">${art(all.art, 'pink')}</span><span class="mn">${esc(all.name)}</span></a></div></li>
          ${CATS.map(cat).join('')}
        </ul>
        <h2 class="mh">Shop by age</h2>
        <div class="mages">${AGES.map((a) => `<a href="/shop?age=${encodeURIComponent(a.id)}" style="--ac:${({ pink: 'var(--pink-deep)', teal: 'var(--teal-deep)', lav: 'var(--lav-deep)', gold: 'var(--gold-deep)' })[a.c] || C[a.c]}"><b>${esc(a.id)}</b><span>${esc(a.label)}</span></a>`).join('')}</div>
        <h2 class="mh">Offers</h2>
        <ul class="mlinks">${link('/shop?type=new&sort=new', 'New arrivals')}${link('/shop?type=sale', 'On sale')}${link('/shop?type=featured', 'Top picks')}</ul>
        <h2 class="mh">Help</h2>
        <ul class="mlinks">${link('/track', 'Track your order')}${link('/page/contact', 'Visit our store')}${link('/account', 'My account')}${S.whatsapp ? link(Z.waLink('Hi Zeekaboo! I have a question.'), 'Questions? WhatsApp us', true) : ''}</ul>
      </div>
    </aside>`;
  };

  let lastFocus = null;
  function openMenu() {
    const d = $('#mdrawer'); lastFocus = document.activeElement;
    d.classList.add('on'); d.removeAttribute('inert'); d.setAttribute('aria-hidden', 'false'); $('#mscrim').classList.add('on');
    $('#menuBtn').setAttribute('aria-expanded', 'true'); document.documentElement.classList.add('locked');
    $('#mclose').focus();
  }
  function closeMenu() {
    const d = $('#mdrawer'); if (!d || !d.classList.contains('on')) return;
    d.classList.remove('on'); d.setAttribute('inert', ''); d.setAttribute('aria-hidden', 'true'); $('#mscrim').classList.remove('on');
    $('#menuBtn').setAttribute('aria-expanded', 'false'); document.documentElement.classList.remove('locked');
    if (lastFocus) lastFocus.focus();
  }

  Z.ui.bindMenuDrawer = function bindMenuDrawer() {
    $('#menuBtn').addEventListener('click', openMenu);
    $('#mclose').addEventListener('click', closeMenu);
    $('#mscrim').addEventListener('click', closeMenu);
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeMenu(); });
    $('#mdrawer').addEventListener('click', (e) => {
      const x = e.target.closest('.mx');
      if (x) {
        const open = x.getAttribute('aria-expanded') !== 'true';
        x.setAttribute('aria-expanded', String(open));
        $('#' + x.getAttribute('aria-controls')).hidden = !open;
        return;
      }
      if (e.target.closest('a')) closeMenu();
    });
    // Open the current category's age groups
    const here = Z.R.path().match(/^\/c\/([^/]+)/);
    if (here) {
      const row = [...document.querySelectorAll('#mdrawer .mrow[data-slug]')].find((r) => r.dataset.slug === decodeURIComponent(here[1]));
      if (row) { row.classList.add('here'); const x = $('.mx', row); if (x) x.click(); }
    }
  };
  Object.assign(Z, { openMenu, closeMenu });
})(window.ZKS);
