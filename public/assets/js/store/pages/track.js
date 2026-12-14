/* Zeekaboo store – order tracking: find an order with its order number and mobile number. */
(function (Z) {
  'use strict';
  const { $, esc, api } = Z;

  function track() {
    Z.setTitle('Track your order');
    Z.app.innerHTML = `<div class="wrap" style="padding-block:clamp(28px,4vw,56px)"><div class="panel narrow" style="padding:clamp(20px,3vw,32px);margin:0 auto">
      <h1 style="font-size:36px;margin-bottom:8px">Track your order</h1><p style="color:var(--soft);margin:0 0 18px">Enter the order number from your confirmation and the mobile number you used.</p>
      <form id="trackForm" novalidate><div class="f"><label for="tNo">Order number</label><input id="tNo" placeholder="ZK-..." required autocomplete="off" style="text-transform:uppercase"></div>
      <div class="f"><label for="tPh">Mobile number</label><input id="tPh" type="tel" inputmode="tel" placeholder="03xx xxxxxxx" required></div>
      <button class="btn pink" type="submit">Find my order</button><div id="tMsg" style="margin-top:12px"></div></form></div></div>`;
    $('#trackForm').addEventListener('submit', async (e) => {
      e.preventDefault(); const b = e.target.querySelector('button'); b.disabled = true;
      try { const r = await api(`/track?number=${encodeURIComponent($('#tNo').value.trim())}&phone=${encodeURIComponent($('#tPh').value.trim())}`); Z.go(`/order/${encodeURIComponent(r.number)}?t=${encodeURIComponent(r.token)}`); } catch (err) { $('#tMsg').innerHTML = `<div class="msg err">${esc(err.message)}</div>`; b.disabled = false; }
    });
  }

  Z.track = track;
})(window.ZKS);
