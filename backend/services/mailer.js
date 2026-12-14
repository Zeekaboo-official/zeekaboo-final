// Sends emails through your SMTP server (set SMTP_* in the environment). If SMTP is not set, emails are skipped.
const config = require('../config');
const { esc } = require('../utils/helpers');

let transport = null;
function getTransport() {
  if (!config.smtp.enabled) return null;
  if (!transport) {
    const nodemailer = require('nodemailer');
    transport = nodemailer.createTransport({
      host: config.smtp.host, port: config.smtp.port, secure: config.smtp.secure,
      auth: config.smtp.user ? { user: config.smtp.user, pass: config.smtp.pass } : undefined,
      connectionTimeout: 15000, greetingTimeout: 15000, socketTimeout: 20000,
      tls: config.isProd ? undefined : { rejectUnauthorized: false },
    });
  }
  return transport;
}

async function send(to, subject, html, text) {
  const t = getTransport();
  if (!t || !to) return false;
  try {
    await t.sendMail({ from: config.smtp.from, to, subject, html, text: text || html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim() });
    return true;
  } catch (e) {
    console.error('Email failed:', subject, '→', to, e.message);
    return false;
  }
}

// Simple branded email layout
function layout(heading, body, storeName = 'Zeekaboo') {
  return `<div style="font-family:Arial,Helvetica,sans-serif;color:#2A1650;max-width:560px;margin:0 auto">
  <div style="background:#FFB81C;border-radius:16px 16px 0 0;padding:16px 22px;font-size:22px;font-weight:bold">${esc(storeName)}</div>
  <div style="border:2px solid #FFE3A0;border-top:0;border-radius:0 0 16px 16px;padding:20px 22px">
  <h2 style="color:#F7457A;margin:0 0 12px">${esc(heading)}</h2>${body}</div>
  <p style="color:#8a80a3;font-size:12px;text-align:center">${esc(storeName)} · ${esc(config.baseUrl.replace(/^https?:\/\//, ''))}</p></div>`;
}

const button = (href, label) => `<p style="margin:18px 0"><a href="${esc(href)}" style="background:#F7457A;color:#fff;text-decoration:none;font-weight:bold;padding:12px 20px;border-radius:999px;display:inline-block">${esc(label)}</a></p>`;

module.exports = { send, layout, button, enabled: () => config.smtp.enabled };
