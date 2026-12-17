"use client";
// Order page: thank-you / payment banner, status steps, payment status, "Pay now" for an unfinished online payment,
// bank-transfer details with the transaction ID / screenshot form, order updates and the items.
// Address: /order/<number>?t=<private key> (the key is in the customer's email and confirmation link).
import { useEffect, useRef, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import type { Order } from "@/lib/types";
import { api, ShopError } from "@/lib/api";
import { rs } from "@/lib/format";
import { getPending, useStore } from "@/lib/store";
import { Icon } from "@/components/ui/Icon";
import { ProductPicture } from "@/components/product/ProductPicture";

const STEPS: [string, string][] = [["pending", "Placed"], ["confirmed", "Confirmed"], ["packed", "Packed"], ["shipped", "On the way"], ["delivered", "Delivered"]];
const when = (d: string) => new Date(d).toLocaleString("en-PK", { dateStyle: "medium", timeStyle: "short" });

export function OrderView({ order: o, bankAccounts, token, isNew, pay }: { order: Order; bankAccounts: string; token: string; isNew: boolean; pay: string }) {
  const { boot, orderDone, count, ready, toast } = useStore();
  const router = useRouter();
  const paid = o.payment_status === "paid";
  const [cartKept, setCartKept] = useState(false);

  useEffect(() => {
    if (!ready) return;
    // the cart is emptied only when the order is really done (online payment confirmed, or cash on delivery / bank)
    const p = getPending();
    setCartKept(!paid && o.payment_method === "payfast" && Boolean(p && p.number === o.number) && count > 0);
    if (paid || o.payment_method !== "payfast") orderDone(o.number);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, paid, o.number, o.payment_method]);
  // Remove "new=1" from the address, so a refresh does not say "Thank you" again
  useEffect(() => {
    if (isNew) window.history.replaceState(window.history.state, "", `/order/${encodeURIComponent(o.number)}?t=${encodeURIComponent(token)}${pay ? "&pay=" + encodeURIComponent(pay) : ""}`);
  }, [isNew, o.number, token, pay]);

  const first = o.customer_name.split(" ")[0];
  let banner: [string, string, string] | null = null;
  if (o.status === "cancelled") banner = ["err", "This order was cancelled", "Please contact us if you have any questions."];
  else if (pay === "fail" && !paid) banner = ["err", "Payment was not completed", `Nothing was charged. Your order is saved${cartKept ? " and your toys are still in your cart" : ""} – you can try paying again below.`];
  else if (pay === "ok" && paid) banner = ["ok", `Thank you, ${first}! Payment received`, `Order ${o.number} is confirmed. We will message you when it ships.`];
  else if (pay === "ok") banner = ["warn", "We are confirming your payment", "This can take a minute. Refresh this page shortly."];
  else if (isNew) banner = ["ok", `Thank you, ${first}!`, o.payment_method === "bank" ? `Order ${o.number} is saved. Please send the payment using the details below.` : `Order ${o.number} is placed. We will call you to confirm.`];
  const stepIdx = STEPS.findIndex((s) => s[0] === o.status);
  const retry = o.payment_method === "payfast" && !paid && o.status !== "cancelled" && boot.paymentMethods.includes("payfast");
  const payStatus = ({ unpaid: o.payment_method === "cod" ? "Pay on delivery" : "Not paid yet", awaiting_verification: "We are checking your payment", paid: "Paid", failed: "Payment failed", refunded: "Refunded" } as Record<string, string>)[o.payment_status] || o.payment_status;

  return (
    <div className="wrap ord-wrap">
      {banner ? (
        <div className={`ord-banner ord-banner--${banner[0]}`} role="status">
          <img src="/assets/images/mark.svg" alt="" width={84} height={84} />
          <div><h1>{banner[1]}</h1><p>{banner[2]}</p></div>
        </div>
      ) : <div className="ord-head"><h1>Order {o.number}</h1><p>Placed {when(o.created_at)}</p></div>}

      <div className="ord">
        <div className="ord__main">
          <section className="panel" aria-labelledby="h-ord">
            <div className="ord__top"><h2 id="h-ord">Order {o.number}</h2><span className={`st st--${o.status}`}>{o.statusLabel}</span></div>
            {o.status === "cancelled" ? <p className="notice notice--err">Cancelled</p> : (
              <ol className="steps" aria-label="Order progress">
                {STEPS.map(([k, label], i) => (
                  <li key={k} className={i < stepIdx ? "is-done" : i === stepIdx ? "is-now" : ""} aria-current={i === stepIdx ? "step" : undefined}>
                    <span className="steps__dot">{i < stepIdx ? <Icon name="check" size={14} weight={3.2} /> : i + 1}</span>{label}
                  </li>
                ))}
              </ol>
            )}
            <dl className="kv">
              <div><dt>Placed</dt><dd>{when(o.created_at)}</dd></div>
              <div><dt>Payment</dt><dd>{o.paymentLabel} · <b>{payStatus}</b></dd></div>
              <div><dt>Deliver to</dt><dd>{o.customer_name}, {o.phone}<br />{o.address}, {o.city}</dd></div>
              {o.notes && <div><dt>Note</dt><dd>{o.notes}</dd></div>}
            </dl>
            <div className="ord__actions">
              {retry && <a className="btn btn--pink" href={`/pay/payfast/${encodeURIComponent(o.number)}?t=${encodeURIComponent(token)}`}><Icon name="lock" size={18} />Pay {rs(o.total)} now</a>}
              <a className="btn btn--ghost" href="/contact">Questions? Contact us</a>
              {!retry && <a className="btn btn--ghost" href="/shop">Continue shopping</a>}
            </div>
            <p className="ord__keep">Save this page&apos;s link to check your order any time, or use <a href="/track-order">Track order</a> with your order number and mobile number.</p>
          </section>

          {o.payment_method === "bank" && o.status !== "cancelled" && !paid && (
            <BankProof o={o} token={token} bankAccounts={bankAccounts} onSent={() => { toast("Payment details sent"); router.refresh(); }} />
          )}

          {o.events && o.events.length > 0 && (
            <section className="panel" aria-labelledby="h-up">
              <h2 id="h-up">Updates</h2>
              <ul className="events">{o.events.map((ev, i) => <li key={i}><span>{ev.message}</span><time dateTime={new Date(ev.created_at).toISOString()}>{when(ev.created_at)}</time></li>)}</ul>
            </section>
          )}
        </div>

        <aside className="panel co__sum" aria-labelledby="h-items">
          <h2 id="h-items">Items</h2>
          <ul className="sum__lines">
            {o.items.map((i, k) => (
              <li key={k}>
                <span className="sum__pic"><ProductPicture image={i.image} art="gift" color="pink" size={56} /><span className="sum__q">{i.qty}</span></span>
                <span className="sum__name"><b>{i.name}</b><small>{i.qty} × {rs(i.price)}</small></span>
                <span className="sum__amt">{rs(i.price * i.qty)}</span>
              </li>
            ))}
          </ul>
          <dl className="sum__tot">
            <div><dt>Subtotal</dt><dd>{rs(o.subtotal)}</dd></div>
            {o.discount > 0 && <div className="sum__disc"><dt>Discount{o.coupon_code ? ` (${o.coupon_code})` : ""}</dt><dd>− {rs(o.discount)}</dd></div>}
            <div><dt>Delivery</dt><dd>{o.delivery_fee ? rs(o.delivery_fee) : "Free"}</dd></div>
            <div className="sum__grand"><dt>Total</dt><dd>{rs(o.total)}</dd></div>
          </dl>
        </aside>
      </div>
    </div>
  );
}

function BankProof({ o, token, bankAccounts, onSent }: { o: Order; token: string; bankAccounts: string; onSent(): void }) {
  const [msg, setMsg] = useState(""); const [busy, setBusy] = useState(false);
  const form = useRef<HTMLFormElement>(null);
  async function send(e: FormEvent) {
    e.preventDefault();
    const fd = new FormData(form.current!); fd.append("t", token);
    const img = fd.get("image");
    if (!String(fd.get("ref") || "").trim() && !(img instanceof File && img.size)) { setMsg("Please enter the transaction ID or attach a screenshot."); return; }
    setBusy(true); setMsg("");
    try { await api(`/orders/${encodeURIComponent(o.number)}/proof`, { method: "POST", body: fd }); form.current?.reset(); onSent(); }
    catch (err) { setMsg(err instanceof ShopError ? err.message : "Your details could not be sent. Please try again."); }
    setBusy(false);
  }
  return (
    <section className="panel" aria-labelledby="h-bank">
      <h2 id="h-bank">Pay by bank or wallet transfer</h2>
      <p>Send <b>{rs(o.total)}</b> to any of these accounts and use <b>{o.number}</b> as the reference:</p>
      <pre className="bankinfo">{bankAccounts}</pre>
      {o.payment_status === "awaiting_verification" && <div className="notice notice--ok"><Icon name="check" size={18} /><p>Thanks! We received your payment details and will confirm soon. You can send more details below if needed.</p></div>}
      <form ref={form} onSubmit={send} className="proof">
        <div className="field"><label htmlFor="pRef">Transaction ID</label><input id="pRef" name="ref" maxLength={80} placeholder="e.g. 0123456789" /></div>
        <div className="field"><label htmlFor="pImg">Payment screenshot <span className="opt">(optional)</span></label><input id="pImg" name="image" type="file" accept="image/*" /></div>
        <button className={"btn btn--pink" + (busy ? " is-busy" : "")} type="submit" disabled={busy}><Icon name="upload" size={18} />{busy ? "Sending…" : "Send payment details"}</button>
        {msg && <div className="notice notice--err" role="alert"><p>{msg}</p></div>}
      </form>
    </section>
  );
}
