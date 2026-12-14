# Notifications – Email and WhatsApp

## Emails (SMTP)

| When | To the customer (if they gave an email) | To the shop |
|---|---|---|
| Order placed | Thank you + items, total and link to the order page. Bank transfer orders also get the account details | "New order" with a link to the admin order page |
| Order status changed by an admin (confirmed, packed, shipped, delivered) | Status update | – |
| Order cancelled | Cancellation notice | – |
| Payment confirmed (PayFast verified, or admin marks Paid) | Payment received | Payment received |
| Customer sends bank transfer details | – | "Check payment" |
| Account created | Welcome | – |
| Forgot password | Reset link (works for 1 hour, one use) | – |

Settings, in the environment variables:

```
SMTP_HOST=smtp.hostinger.com     # Hostinger email; or your provider's SMTP server
SMTP_PORT=465
SMTP_SECURE=true                 # true for port 465, false for 587
SMTP_USER=orders@zeekaboo.com
SMTP_PASS=the-mailbox-password
MAIL_FROM=Zeekaboo <orders@zeekaboo.com>
ORDER_NOTIFY_EMAIL=you@example.com   # where shop notifications go (defaults to the store email in Settings)
```

On Hostinger:

1. Create the mailbox in hPanel → **Emails** → `orders@zeekaboo.com`.
2. Use its password in `SMTP_PASS`.
3. Set up SPF and DKIM for the domain, so emails don't go to spam. hPanel → Emails → Email Deliverability does this.

If `SMTP_HOST` is empty, no emails are sent and everything else still works. Admin → Settings → Server shows whether emails are on.

The code is in `backend/services/mailer.js` (sending and layout) and `backend/services/notifications.js` (what is sent when).

**Tested:** every email in the table above was sent to a local test mail server and checked. The password-reset link was opened and used.

## WhatsApp (optional)

This uses Meta's official **WhatsApp Business Cloud API**. A message to a customer who has not chatted with you in the last 24 hours must use a **message template** that Meta has approved.

You need:

1. A Meta Business account and a WhatsApp Business app in https://developers.facebook.com.
2. A phone number added to WhatsApp Cloud API. This gives you the **Phone number ID**.
3. A **permanent access token**, made with a System User in Meta Business settings.
4. Two approved templates:
   - Order confirmation. Body parameters: {{1}} first name, {{2}} order number, {{3}} total. Example: "Hi {{1}}, thank you for your Zeekaboo order {{2}} ({{3}}). We'll confirm it shortly."
   - Status update. Body parameters: {{1}} first name, {{2}} order number, {{3}} status. Example: "Hi {{1}}, your Zeekaboo order {{2}} is now: {{3}}."

Environment variables:
```
WHATSAPP_TOKEN=...
WHATSAPP_PHONE_NUMBER_ID=...
WHATSAPP_TEMPLATE_ORDER=order_confirmation
WHATSAPP_TEMPLATE_STATUS=order_status
WHATSAPP_TEMPLATE_LANG=en
```

The code is in `backend/services/whatsapp.js`. **Status: built but not tested against Meta**, because that needs your account and approved templates. A failed WhatsApp message is logged and never blocks an order.

The "WhatsApp customer" button on the admin order page and the WhatsApp links in the store open a normal WhatsApp chat. They don't need any of this.
