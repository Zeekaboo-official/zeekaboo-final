// Optional WhatsApp messages through the official WhatsApp Business Cloud API (Meta).
// Needs WHATSAPP_TOKEN, WHATSAPP_PHONE_NUMBER_ID and approved message templates (see docs/NOTIFICATIONS.md).
// If these are not set, nothing is sent. Messages to customers outside a 24-hour chat window must use templates.
const config = require('../config');

const wa = config.whatsapp;

// 03001234567 → 923001234567
const toIntl = (phone) => String(phone || '').replace(/\D/g, '').replace(/^0(?=3\d{9}$)/, '92');

async function sendTemplate(phone, templateName, params) {
  if (!wa.enabled || !templateName || !phone) return false;
  const body = {
    messaging_product: 'whatsapp', to: toIntl(phone), type: 'template',
    template: { name: templateName, language: { code: wa.language }, components: [{ type: 'body', parameters: params.map((p) => ({ type: 'text', text: String(p).slice(0, 200) })) }] },
  };
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 15000);
  try {
    const res = await fetch(`https://graph.facebook.com/${wa.apiVersion}/${encodeURIComponent(wa.phoneNumberId)}/messages`, {
      method: 'POST', signal: ctrl.signal,
      headers: { Authorization: `Bearer ${wa.token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    if (!res.ok) { console.error('WhatsApp send failed', res.status, (await res.text()).slice(0, 300)); return false; }
    return true;
  } catch (e) {
    console.error('WhatsApp send failed:', e.message);
    return false;
  } finally { clearTimeout(timer); }
}

module.exports = { sendTemplate, enabled: () => wa.enabled };
