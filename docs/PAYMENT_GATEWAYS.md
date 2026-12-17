# Payments – Configuration Guide

At checkout (section 4, "Payment method") the customer sees **two main methods**:

| Checkout choice | What happens | Can be chosen when | How the order gets "Paid" |
|---|---|---|---|
| **Online payment** (selected first) – with **PayFast** shown underneath | The customer is sent to PayFast's secure page and pays there by debit / credit card (Visa, Mastercard), JazzCash, Easypaisa or bank account | PayFast switched on **and** `PAYFAST_MERCHANT_ID` + `PAYFAST_SECURED_KEY` set | Automatically, **only** after PayFast's signed response passes the check on the server |
| **Cash on Delivery** | PayFast part disappears; the order is placed straight away | Switched on | You mark it **Paid** after the rider collects the money |
| *Bank transfer* (optional third method) | Account details shown | Switched on **and** account details entered in Settings – otherwise not listed | You check the transaction ID / screenshot and mark it **Paid** |

Each method is switched on in **Admin → Settings → Payments**. If Online payment is switched on but the PayFast keys are
missing, it is shown greyed out ("Not available yet"), Cash on Delivery is selected instead, and the server refuses
online-payment orders. The order timeline records "Order placed (Online payment via PayFast)".

Card numbers and CVV are typed **only on PayFast's page**: the shop never shows a card form and never receives or
stores card details. A double click or a refresh cannot create a second order, and a PayFast payment is recorded
only once even if PayFast sends its notification several times.

**What your PayFast merchant account must have:** card acceptance (Visa / Mastercard) enabled. PayFast decides which
instruments appear on its page for your merchant account; if customers don't see cards there, ask PayFast to enable card
payments on your Merchant ID. Nothing in the website can switch that on.

## Rules the code follows

- No order is ever marked paid by the browser or by a redirect alone. The server recomputes PayFast's `validation_hash`, which is `sha256(basket_id|secured_key|merchant_id|err_code)`, and compares it in constant time. A forged or unsigned message is logged and ignored. This was tested.
- If PayFast reports an amount that does not match the order total, the order is marked **failed**, not paid.
- Every gateway message is saved in `payment_logs`. You can see them in the order page under "PayFast log".
- Each payment has a row in the `payments` table. `verified = 1` is set only after a valid gateway signature, or when an admin marks the payment paid.
- No credentials are in the code. They come only from environment variables.
- Online orders that stay unpaid for 24 hours are cancelled automatically, and their stock is returned.

## Activating PayFast (Pakistan)

PayFast is run by APPS. It accepts Visa and Mastercard cards, JazzCash, Easypaisa, UPaisa and bank accounts on one secure page.

1. Apply for a merchant account at https://gopayfast.com. You will need your CNIC, business details and bank account. PayFast will give you:
   - **Merchant ID**
   - **Secured Key**
   - Sandbox (test) access first, then live access after approval.
2. Give PayFast these addresses if they ask for them. The app also sends them with every payment:
   - Success / failure return URL: `https://zeekaboo.com/pay/payfast/return`
   - Checkout / IPN (server notification) URL: `https://zeekaboo.com/pay/payfast/ipn`
3. **On Cloudflare:** Workers & Pages → zeekaboo-final → Settings → Variables and Secrets → add the secrets
   `PAYFAST_MERCHANT_ID` and `PAYFAST_SECURED_KEY`. `PAYFAST_MODE` (`sandbox` / `live`), `PAYFAST_MERCHANT_NAME` and `BASE_URL`
   are in `wrangler.jsonc` → `vars`. Then redeploy (docs/CLOUDFLARE_DEPLOYMENT.md, step 8).
   **On your computer (`npm run dev:node`, testing only):** add them to `.env`:
   ```
   PAYFAST_MERCHANT_ID=your-merchant-id
   PAYFAST_SECURED_KEY=your-secured-key
   PAYFAST_MERCHANT_NAME=Zeekaboo
   PAYFAST_MODE=sandbox        # live once PayFast approves you
   BASE_URL=https://zeekaboo.com
   ```
4. In **Admin → Settings → Payments**, tick "PayFast: Debit card, Credit card, JazzCash, Easypaisa". The Settings page will now say "PayFast is connected (sandbox mode)", and at checkout Debit card, Credit card and PayFast can be chosen.
5. **Test in sandbox:**
   - Place an order, choose online payment, pay with PayFast's test details, and check that the order page says "Payment received".
   - Place a second order and cancel the payment. Check that it says "Payment was not completed".
6. Switch `PAYFAST_MODE=live` and do one small real payment.

**Please check with PayFast** when you receive your merchant guide. The integration follows PayFast's published flow:
- `GetAccessToken` → form post to `PostTransaction` → return URL plus IPN with `validation_hash`.

If their guide for your account uses different field names, adjust them in `backend/services/payments/payfast.js`. That one file contains all the PayFast specifics.

### How it was tested

There was no real PayFast account during development. The whole flow was tested against a **local stand-in gateway** that signs responses with the documented formula. These were tested:

- the token request;
- the redirect to the gateway;
- a successful payment, which marked the order paid and confirmed, and sent the email;
- a cancelled payment, which marked it failed;
- paying again after a failure;
- a forged IPN and a forged return link, which were both rejected and left the order unpaid;
- a correctly signed IPN, which marked the order paid.

The real PayFast sandbox has **not** been tested.

## JazzCash / Easypaisa direct, or other gateways

**Not built.** Customers can already pay with JazzCash and Easypaisa through PayFast, or by sending money to the wallet numbers you list for bank/wallet transfer.

To add a direct gateway later:

1. Create `backend/services/payments/<name>.js` with the same functions as `payfast.js`: `getAccessToken` or equivalent, `checkoutFields`, `checkoutUrl` and `verifyResponse`.
2. Register it in `backend/services/payments/index.js` and in `paymentMethods()` in `backend/services/orders.js`.
3. Add its routes in `backend/routes/payments.routes.js` and `backend/controllers/payments.controller.js`.
4. Allow `'<name>'` in the `orders_method_chk` constraint with a new migration file.
5. Add its label in `src/lib/format.ts` (`METHOD`, and `PAYOPT` if it is a new checkout choice) and its option in
   `src/components/checkout/Checkout.tsx`.

What you'll need from each provider:
- **JazzCash:** Merchant ID, Password and Integrity Salt from the JazzCash merchant portal.
- **Easypaisa:** Store ID and Hash Key from Easypaisa's merchant portal.
