/* Component: announcement bar – the scrolling messages at the very top.
   The messages themselves are edited in Admin → Settings → "Top bar messages". Style: assets/css/store/header.css (.ann) */
(function (Z) {
  'use strict';
  const { esc, ICON } = Z;
  Z.ui = Z.ui || {};
  Z.ui.announcementBar = function announcementBar(S) {
    const ann = (S.announcements || []).map((a) => `<span>${ICON.star}${esc(a)}</span>`).join('');
    return ann ? `<div class="ann" role="note"><div class="track" aria-hidden="true">${ann}${ann}</div><span class="sr">${esc((S.announcements || []).join('. '))}</span></div>` : '';
  };
})(window.ZKS);
