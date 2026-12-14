/* Zeekaboo admin panel – Pages: edit the text of information pages (shipping, returns, privacy...) and add new ones. */
(function (K) {
  'use strict';
  const { $, $$, esc, rs, dt, STATUS, PAY, METHOD, AGES, C, TINT, art, ARTS, COLORS, A, H, ask, api, toast, fail, pill, thumbOf, opts, main, top, pager, loadCats, qsHash } = K;
  const route = () => K.route();

  // ---------- pages ----------
  async function pages(slug) {
    const { items } = await api('/pages');
    const pg = slug === 'new' ? { slug: '', title: '', body: '' } : items.find((x) => x.slug === slug);
    main().innerHTML = top('Pages', '<a class="btn pink" href="#/pages/new">+ Add page</a>') + `<div class="grid2"><div>${pg ? `<form class="card" id="gf"><div id="gerr"></div>
        <div class="f"><label for="gt">Title</label><input id="gt" name="title" required maxlength="120" value="${esc(pg.title)}"></div>
        ${slug === 'new' ? '<div class="f"><label for="gs">Link name</label><input id="gs" name="slug" required maxlength="60" placeholder="e.g. gift-wrapping"><span class="hint">The page will be at /page/your-link-name</span></div>' : `<p class="muted">Address: <a href="/page/${esc(pg.slug)}" target="_blank" rel="noopener">/page/${esc(pg.slug)}</a></p>`}
        <div class="f"><label for="gb">Text</label><textarea id="gb" name="body" style="min-height:340px">${esc(pg.body)}</textarea><span class="hint">Leave an empty line between paragraphs.</span></div>
        <div style="display:flex;gap:8px"><button class="btn pink" type="submit" style="flex:1">Save page</button>${slug !== 'new' ? '<button class="btn danger" type="button" id="gdel">Delete</button>' : ''}</div></form>` : '<div class="card muted">Choose a page to edit. The footer links to: shipping, returns, contact, privacy, terms and about.</div>'}</div>
      <div class="card"><table><tbody>${items.map((x) => `<tr><td><b>${esc(x.title)}</b><br><span class="muted">/page/${esc(x.slug)}</span></td><td><a class="btn ghost sm" href="#/pages/${encodeURIComponent(x.slug)}">Edit</a></td></tr>`).join('')}</tbody></table></div></div>`;
    if (!pg) return;
    $('#gf').addEventListener('submit', async (e) => {
      e.preventDefault(); const f = e.target; const s = slug === 'new' ? f.slug.value : slug;
      try { const r = await api('/pages/' + encodeURIComponent(s), { method: 'PUT', body: { title: f.title.value, body: f.body.value } }); toast('Page saved'); H.set('#/pages/' + encodeURIComponent(r.slug)); } catch (err) { $('#gerr').innerHTML = `<div class="msg err">${esc(err.message)}</div>`; }
    });
    const del = $('#gdel'); if (del) del.addEventListener('click', async () => { if (!await ask('Delete this page?')) return; try { await api('/pages/' + encodeURIComponent(slug), { method: 'DELETE' }); toast('Page deleted'); H.set('#/pages'); } catch (e) { fail(e); } });
  }

  Object.assign(K.views, { pages });
})(window.ZKA);
