// Local stand-ins for the two outside services, used only by the test suite:
//   • SMTP sink (default port 2525): accepts every email the shop sends and keeps it in memory.
//   • PayFast sandbox stand-in (default port 4010): answers the access-token request and the payment form post.
//   • Inspection API (default port 4011): GET /mail?to=<address> → emails sent to that address (newest last),
//     DELETE /mail → forget all emails, GET /payfast/tokens → token requests received.
// Start:  node tests/support/mocks.mjs   (Ctrl+C to stop). Point the shop at it with the settings in tests/README.md.
// Nothing here talks to the real PayFast or a real mail server.
import net from 'node:net';
import http from 'node:http';

const SMTP_PORT = Number(process.env.MOCK_SMTP_PORT || 2525);
const PAYFAST_PORT = Number(process.env.MOCK_PAYFAST_PORT || 4010);
const API_PORT = Number(process.env.MOCK_API_PORT || 4011);

const mails = [];
const tokens = [];

// ---------- SMTP sink (plain SMTP, no TLS, no auth needed) ----------
function decodeQP(s) {
  return s.replace(/=\r?\n/g, '').replace(/=([0-9A-F]{2})/gi, (_, h) => String.fromCharCode(parseInt(h, 16)));
}
function bodyText(raw) {
  // good enough for nodemailer output: quoted-printable or base64 parts, joined
  const parts = raw.split(/\r?\n--[^\r\n]+/);
  return parts.map((p) => {
    const [head, ...rest] = p.split(/\r?\n\r?\n/);
    const body = rest.join('\n\n');
    if (/content-transfer-encoding:\s*base64/i.test(head)) { try { return Buffer.from(body.replace(/\s+/g, ''), 'base64').toString('utf8'); } catch { return body; } }
    if (/content-transfer-encoding:\s*quoted-printable/i.test(head)) return decodeQP(body);
    return body;
  }).join('\n');
}
const smtp = net.createServer((sock) => {
  let buf = ''; let inData = false; let cur = { to: [], from: '' };
  const say = (l) => sock.write(l + '\r\n');
  say('220 zeekaboo-test-smtp ready');
  sock.on('data', (chunk) => {
    buf += chunk.toString('utf8');
    for (;;) {
      if (inData) {
        const end = buf.indexOf('\r\n.\r\n');
        if (end < 0) return;
        const raw = buf.slice(0, end); buf = buf.slice(end + 5); inData = false;
        const subject = (raw.match(/^Subject:\s*(.*)$/mi) || [])[1] || '';
        mails.push({ at: Date.now(), from: cur.from, to: cur.to, subject: subject.trim(), text: bodyText(raw) });
        cur = { to: [], from: '' };
        say('250 OK queued');
        continue;
      }
      const nl = buf.indexOf('\r\n'); if (nl < 0) return;
      const line = buf.slice(0, nl); buf = buf.slice(nl + 2);
      const cmd = line.slice(0, 4).toUpperCase();
      if (cmd === 'EHLO' || cmd === 'HELO') { sock.write('250-zeekaboo-test-smtp\r\n250-8BITMIME\r\n250 SMTPUTF8\r\n'); }
      else if (cmd === 'MAIL') { cur.from = (line.match(/<([^>]*)>/) || [])[1] || ''; say('250 OK'); }
      else if (cmd === 'RCPT') { cur.to.push(((line.match(/<([^>]*)>/) || [])[1] || '').toLowerCase()); say('250 OK'); }
      else if (cmd === 'DATA') { inData = true; say('354 End data with <CR><LF>.<CR><LF>'); }
      else if (cmd === 'RSET') { cur = { to: [], from: '' }; say('250 OK'); }
      else if (cmd === 'NOOP') say('250 OK');
      else if (cmd === 'QUIT') { say('221 Bye'); sock.end(); return; }
      else say('250 OK');
    }
  });
  sock.on('error', () => {});
});

// ---------- PayFast stand-in ----------
let gatewayDown = false; // switched by POST /payfast/down?on=1 on the inspection API
const payfast = http.createServer((req, res) => {
  let body = '';
  req.on('data', (c) => { body += c; });
  req.on('end', () => {
    const params = Object.fromEntries(new URLSearchParams(body));
    if (req.url.startsWith('/Ecommerce/api/Transaction/GetAccessToken')) {
      tokens.push({ at: Date.now(), ...params });
      if (gatewayDown || params.BASKET_ID === 'FAIL-TOKEN') { res.writeHead(500); return res.end('error'); }
      res.writeHead(200, { 'Content-Type': 'application/json' });
      return res.end(JSON.stringify({ MERCHANT_ID: params.MERCHANT_ID, ACCESS_TOKEN: 'test-token-' + params.BASKET_ID }));
    }
    if (req.url.startsWith('/Ecommerce/api/Transaction/PostTransaction')) {
      res.writeHead(200, { 'Content-Type': 'text/html' });
      return res.end(`<!DOCTYPE html><title>PayFast test page</title><h1>PayFast test page</h1><p id="basket">${params.BASKET_ID || ''}</p><p id="amount">${params.TXNAMT || ''}</p>`);
    }
    res.writeHead(404); res.end();
  });
});

// ---------- inspection API ----------
const api = http.createServer((req, res) => {
  const u = new URL(req.url, 'http://localhost');
  res.setHeader('Content-Type', 'application/json');
  if (u.pathname === '/mail' && req.method === 'DELETE') { mails.length = 0; return res.end('{"ok":true}'); }
  if (u.pathname === '/mail') {
    const to = (u.searchParams.get('to') || '').toLowerCase();
    return res.end(JSON.stringify(to ? mails.filter((m) => m.to.includes(to)) : mails));
  }
  if (u.pathname === '/payfast/down' && req.method === 'POST') { gatewayDown = u.searchParams.get('on') === '1'; return res.end(JSON.stringify({ down: gatewayDown })); }
  if (u.pathname === '/payfast/tokens') return res.end(JSON.stringify(tokens));
  res.statusCode = 404; res.end('{}');
});

smtp.listen(SMTP_PORT, '127.0.0.1', () => console.log(`mock SMTP on 127.0.0.1:${SMTP_PORT}`));
payfast.listen(PAYFAST_PORT, '127.0.0.1', () => console.log(`mock PayFast on http://127.0.0.1:${PAYFAST_PORT}`));
api.listen(API_PORT, '127.0.0.1', () => console.log(`mock inspection API on http://127.0.0.1:${API_PORT}`));
