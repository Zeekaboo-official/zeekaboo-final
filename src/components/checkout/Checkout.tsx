"use client";
// Checkout: 1 contact, 2 shipping address (Pakistan), 3 shipping method, 4 payment, and the order summary with the
// discount code. Prices, delivery fee and discount always come from the server (POST /api/cart/quote); the order is
// placed with POST /api/orders. The same rules as the store before the redesign:
//  • Online payment (PayFast) is chosen first when it is set up. The cart is kept until PayFast confirms the payment.
//  • Cash on delivery / bank transfer: the cart is emptied and the order page opens.
//  • One key per checkout visit, so an order sent twice is placed once.
//  • Logged-in customers get their details and saved addresses filled in; guests' details are remembered on this device.
import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { api, ShopError } from "@/lib/api";
import { rs } from "@/lib/format";
import { getPending, setPending, useStore } from "@/lib/store";
import type { Customer, CustomerAddress, PaymentOption } from "@/lib/types";
import { Icon } from "@/components/ui/Icon";
import { ProductPicture } from "@/components/product/ProductPicture";

interface QuoteLine { id: number; name: string; price: number; qty: number; stock: number; image?: string }
interface Quote { lines: QuoteLine[]; subtotal: number; discount: number; deliveryFee: number; total: number; couponError?: string }
type Fields = { first_name: string; last_name: string; email: string; phone: string; province: string; city: string; area: string; street: string; house: string; postal_code: string; notes: string };

const PROVINCES = ["Sindh", "Punjab", "Khyber Pakhtunkhwa", "Balochistan", "Islamabad Capital Territory", "Gilgit-Baltistan", "Azad Jammu & Kashmir"];
// Picks the province for well-known cities (the customer can still change it)
const CITY_PROVINCE: Record<string, string> = { Karachi: "Sindh", Hyderabad: "Sindh", Sukkur: "Sindh", Lahore: "Punjab", Rawalpindi: "Punjab", Faisalabad: "Punjab", Multan: "Punjab", Sialkot: "Punjab", Gujranwala: "Punjab", Bahawalpur: "Punjab", Islamabad: "Islamabad Capital Territory", Peshawar: "Khyber Pakhtunkhwa", Abbottabad: "Khyber Pakhtunkhwa", Quetta: "Balochistan", Gilgit: "Gilgit-Baltistan", Muzaffarabad: "Azad Jammu & Kashmir" };
const TITLE: Record<PaymentOption["id"], [string, string]> = { online: ["Online payment", "Debit / credit card, JazzCash, Easypaisa or bank account"], cod: ["Cash on Delivery", "Pay in cash when your order arrives"], bank: ["Bank transfer", "Send the amount to our account"] };
const PHONE = /^(\+92|0092|92|0)?3\d{9}$/;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const split = (n: string) => { const p = String(n || "").trim().split(/\s+/); return { first_name: p[0] || "", last_name: p.slice(1).join(" ") }; };
const newKey = () => (typeof crypto !== "undefined" && crypto.randomUUID ? crypto.randomUUID() : String(Date.now()) + Math.random().toString(36).slice(2));

export function Checkout() {
  const { boot, lines, ready, items, cartSig, clear, openCart, syncInfo } = useStore();
  const router = useRouter();
  const S = boot.settings; const D = S.delivery;
  const options: PaymentOption[] = boot.paymentOptions || boot.paymentMethods.map((m) => ({ id: m === "payfast" ? "online" : m, method: m, available: true }));
  const usable = options.filter((o) => o.available);
  const cities = S.cities && S.cities.length ? S.cities : ["Karachi"];
  const provinces = boot.provinces && boot.provinces.length ? boot.provinces : PROVINCES;

  const [f, setF] = useState<Fields>({ first_name: "", last_name: "", email: "", phone: "", province: "Sindh", city: cities.includes("Karachi") ? "Karachi" : cities[0], area: "", street: "", house: "", postal_code: "", notes: "" });
  const [bad, setBad] = useState<Record<string, boolean>>({});
  const [me, setMe] = useState<{ customer: Customer | null; addresses: CustomerAddress[] }>({ customer: null, addresses: [] });
  const [saveAddr, setSaveAddr] = useState(false);
  const [pay, setPay] = useState<PaymentOption["id"] | "">((usable.find((o) => o.id === "online") || usable[0])?.id || "");
  const [coupon, setCoupon] = useState(""); const [couponInput, setCouponInput] = useState("");
  const [quote, setQuote] = useState<Quote | null>(null); const [quoteErr, setQuoteErr] = useState("");
  const [busy, setBusy] = useState(false); const [formErr, setFormErr] = useState("");
  const [pend, setPend] = useState<ReturnType<typeof getPending>>(null);
  const orderKey = useRef("");
  const refs = useRef<Record<string, HTMLInputElement | HTMLSelectElement | null>>({});

  // Details from earlier orders on this device, then the account (logged in)
  useEffect(() => {
    if (!orderKey.current) orderKey.current = newKey();
    let saved: Partial<Fields> = {};
    try { saved = JSON.parse(localStorage.getItem("zk-customer") || "{}") || {}; } catch { /* ignore */ }
    const apply = (x: Partial<Fields>) => setF((old) => {
      const n = { ...old, ...Object.fromEntries(Object.entries(x).filter(([, v]) => v !== undefined && v !== null)) } as Fields;
      if (!cities.includes(n.city)) n.city = old.city;
      if (!x.province && CITY_PROVINCE[n.city]) n.province = CITY_PROVINCE[n.city];
      return n;
    });
    apply(saved);
    api<{ customer: Customer | null; addresses: CustomerAddress[] }>("/account/me").then((m) => {
      setMe({ customer: m.customer, addresses: m.addresses || [] });
      if (!m.customer) return;
      const addrs = m.addresses || [];
      const def = addrs.find((a) => a.is_default) || addrs[0];
      setSaveAddr(!addrs.length);
      apply(def ? { ...split(def.name), phone: def.phone, city: def.city, street: saved.street || def.address, email: m.customer.email }
        : { ...(saved.first_name ? {} : split(m.customer.name)), phone: saved.phone || m.customer.phone, email: m.customer.email });
    }).catch(() => { /* guest checkout still works */ });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // An earlier online payment for this same cart was not finished: offer to pay for that order instead
  useEffect(() => { if (ready) { const p = getPending(); setPend(p && p.sig === cartSig() ? p : null); } }, [ready, items, cartSig]);

  // only the toys and quantities matter for the total (not the saved names / prices, which the quote updates)
  const cartItems = useMemo(() => Object.entries(items).filter(([, q]) => q > 0).map(([id, qty]) => ({ id: Number(id), qty })), [items]);
  const refresh = useCallback(async () => {
    if (!cartItems.length) return;
    try {
      const q = await api<Quote>("/cart/quote", { method: "POST", body: { items: cartItems, city: f.city, coupon } });
      setQuote(q); setQuoteErr("");
      syncInfo(q.lines);
    } catch (e) { setQuoteErr(e instanceof ShopError ? e.message : "Your total could not be worked out."); }
  }, [cartItems, f.city, coupon, syncInfo]);
  useEffect(() => { if (ready) refresh(); }, [ready, refresh]);

  const set = (k: keyof Fields, v: string) => { setF((o) => ({ ...o, [k]: v })); if (bad[k]) setBad((b) => ({ ...b, [k]: false })); };
  const chooseCity = (city: string) => setF((o) => ({ ...o, city, province: CITY_PROVINCE[city] || o.province }));
  const chooseSaved = (id: string) => {
    const a = me.addresses.find((x) => String(x.id) === id); if (!a) return;
    setF((o) => ({ ...o, ...split(a.name), phone: a.phone, street: a.address, ...(cities.includes(a.city) ? { city: a.city, province: CITY_PROVINCE[a.city] || o.province } : {}) }));
    setSaveAddr(false);
  };

  const sel = options.find((o) => o.id === pay);
  const method = sel?.method || "";
  const stockIssues = quote ? quote.lines.filter((l) => l.qty > l.stock) : [];

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (busy || !quote || !sel) return;
    const phone = f.phone.replace(/[\s-]/g, "");
    const v = (k: keyof Fields) => f[k].trim();
    const checks: [keyof Fields, boolean][] = [
      ["first_name", v("first_name").length >= 2], ["last_name", v("last_name").length >= 1], ["email", EMAIL.test(v("email"))],
      ["phone", PHONE.test(phone)], ["province", Boolean(v("province"))], ["area", v("area").length >= 2],
      ["street", v("street").length >= 3], ["postal_code", !v("postal_code") || /^\d{5}$/.test(v("postal_code"))],
    ];
    const wrong = Object.fromEntries(checks.filter(([, ok]) => !ok).map(([k]) => [k, true]));
    setBad(wrong);
    const firstBad = checks.find(([, ok]) => !ok);
    if (firstBad) { refs.current[firstBad[0]]?.focus(); return; }
    const customer = { first_name: v("first_name"), last_name: v("last_name"), email: v("email"), phone, country: "Pakistan", province: v("province"), city: f.city, area: v("area"), street: v("street"), house: v("house"), postal_code: v("postal_code"), notes: v("notes") };
    try { localStorage.setItem("zk-customer", JSON.stringify({ ...customer, notes: undefined })); } catch { /* private mode */ }
    setBusy(true); setFormErr("");
    try {
      const r = await api<{ next: string; number?: string }>("/orders", { method: "POST", body: { customer, items: cartItems, coupon, payment_option: sel.id, payment_method: sel.method, idempotency_key: orderKey.current } });
      if (me.customer && saveAddr) {
        const address = [customer.house, customer.street, customer.area].filter(Boolean).join(", ");
        await api("/account/addresses", { method: "POST", body: { label: "Home", name: `${customer.first_name} ${customer.last_name}`, phone, city: customer.city, address } }).catch(() => {});
      }
      if (r.next.startsWith("/pay/")) {
        // Online payment: keep the cart until PayFast confirms the payment
        setPending({ number: r.number || decodeURIComponent(r.next.split("/")[3].split("?")[0]), next: r.next, sig: cartSig() });
        window.location.assign(r.next);
      } else {
        // Cash on delivery / bank transfer: the order is placed, so the cart is emptied now
        clear(); setPending(null);
        router.replace(r.next + "&new=1");
      }
    } catch (err) {
      setBusy(false);
      const m = err instanceof ShopError ? err : null;
      setFormErr(m?.message || "Your order could not be placed. Please try again.");
      if (m && (m.status === 409 || /stock|available/i.test(m.message))) refresh();
    }
  }

  if (!ready) return <div className="wrap co-wrap"><div className="skel" style={{ height: 420 }} aria-label="Loading checkout" /></div>;
  if (!lines.length) return (
    <div className="wrap empty">
      <img className="mascot" src="/assets/images/mark.svg" alt="" width={140} height={140} />
      <h1>Your cart is empty</h1>
      <p>Add some toys first, then come back to check out.</p>
      <div className="actions"><a className="btn btn--pink" href="/shop">Shop toys</a></div>
    </div>
  );

  const field = (k: keyof Fields, label: React.ReactNode, err: string, props: React.InputHTMLAttributes<HTMLInputElement> = {}, hint?: string) => (
    <div className="field">
      <label htmlFor={"c-" + k}>{label}</label>
      <input id={"c-" + k} ref={(el) => { refs.current[k] = el; }} value={f[k]} onChange={(e) => set(k, e.target.value)} aria-invalid={bad[k] || undefined} aria-describedby={bad[k] ? `c-${k}-err` : hint ? `c-${k}-hint` : undefined} {...props} />
      {bad[k] && <p className="err" id={`c-${k}-err`}>{err}</p>}
      {hint && !bad[k] && <p className="hint" id={`c-${k}-hint`}>{hint}</p>}
    </div>
  );
  const fee = (n: number) => (n ? rs(n) : "Free");
  const shipText = `Karachi ${fee(D.karachiFee)} · other cities ${fee(D.otherFee)}${D.freeOver ? ` · free on orders over ${rs(D.freeOver)}` : ""}`;
  const info = Object.fromEntries(lines.map((l) => [l.id, l]));

  return (
    <div className="wrap co-wrap">
      <div className="co-head">
        <h1>Checkout</h1>
        <p className="co-secure"><Icon name="lock" size={18} />Secure checkout</p>
      </div>
      <form className="co" onSubmit={submit} noValidate>
        <div className="co__main">
          {pend && (
            <div className="notice notice--warn" role="status">
              <Icon name="alert" size={20} />
              <div><p>You already placed order <b>{pend.number}</b> for these toys, but the online payment was not finished.</p>
                <p className="co-pend"><a className="btn btn--pink btn--sm" href={pend.next}>Pay for order {pend.number}</a><span>Or place a new order below – for example to pay cash on delivery.</span></p></div>
            </div>
          )}
          <div className="co-acct">
            {me.customer ? <>
              <span>Logged in as <b>{me.customer.name}</b> · <a href="/account">My account</a></span>
              {me.addresses.length > 1 && <label className="co-acct__saved"><span className="sr">Saved address</span>
                <select defaultValue={String((me.addresses.find((a) => a.is_default) || me.addresses[0]).id)} onChange={(e) => chooseSaved(e.target.value)}>
                  {me.addresses.map((a) => <option key={a.id} value={a.id}>{a.label} – {a.address}, {a.city}</option>)}
                </select></label>}
            </> : <span>Have an account? <a href="/login?next=%2Fcheckout">Log in</a> for faster checkout – or just continue as a guest.</span>}
          </div>

          <section className="co-sec panel" aria-labelledby="h-contact">
            <h2 id="h-contact"><span className="stepn">1</span>Contact information</h2>
            <div className="grid2">
              {field("first_name", "First name", "Please enter your first name", { autoComplete: "given-name", maxLength: 60, required: true })}
              {field("last_name", "Last name", "Please enter your last name", { autoComplete: "family-name", maxLength: 60, required: true })}
            </div>
            <div className="grid2">
              {field("email", "Email address", "Please enter a valid email address", { type: "email", autoComplete: "email", maxLength: 120, required: true }, "Your order confirmation is sent here.")}
              {field("phone", "Mobile number", "Please enter a valid Pakistani mobile number (03xx xxxxxxx)", { type: "tel", inputMode: "tel", placeholder: "03xx xxxxxxx", autoComplete: "tel", required: true }, "We call you on this number about your delivery.")}
            </div>
          </section>

          <section className="co-sec panel" aria-labelledby="h-ship">
            <h2 id="h-ship"><span className="stepn">2</span>Shipping address</h2>
            <div className="grid2">
              <div className="field"><label htmlFor="c-country">Country</label><select id="c-country" disabled><option>Pakistan</option></select><p className="hint">We deliver within Pakistan.</p></div>
              <div className="field"><label htmlFor="c-province">Province</label>
                <select id="c-province" ref={(el) => { refs.current.province = el; }} value={f.province} onChange={(e) => set("province", e.target.value)} aria-invalid={bad.province || undefined} required>
                  <option value="">Choose province</option>{provinces.map((p) => <option key={p}>{p}</option>)}
                </select>{bad.province && <p className="err">Please choose your province</p>}</div>
            </div>
            <div className="grid2">
              <div className="field"><label htmlFor="c-city">City</label>
                <select id="c-city" value={f.city} onChange={(e) => chooseCity(e.target.value)}>{cities.map((c) => <option key={c}>{c}</option>)}</select></div>
              {field("area", "Area", "Please enter your area", { autoComplete: "address-level3", maxLength: 120, placeholder: "e.g. Gulshan-e-Iqbal Block 13", required: true })}
            </div>
            {field("street", "Street address", "Please enter your street address", { autoComplete: "address-line1", maxLength: 200, placeholder: "Street, road, nearby landmark", required: true })}
            <div className="grid2">
              {field("house", <>House / apartment no. <span className="opt">(optional)</span></>, "", { autoComplete: "address-line2", maxLength: 80, placeholder: "House 12, Flat B-4" })}
              {field("postal_code", <>Postal code <span className="opt">(optional)</span></>, "Postal code should be 5 digits", { inputMode: "numeric", autoComplete: "postal-code", maxLength: 5, placeholder: "75300" })}
            </div>
            <div className="field"><label htmlFor="c-notes">Delivery instructions <span className="opt">(optional)</span></label>
              <textarea id="c-notes" maxLength={300} placeholder="Gift wrap, best time to deliver, call before coming…" value={f.notes} onChange={(e) => set("notes", e.target.value)} /></div>
            {me.customer && <label className="check"><input type="checkbox" checked={saveAddr} onChange={(e) => setSaveAddr(e.target.checked)} /> Save this address to my account</label>}
          </section>

          <section className="co-sec panel" aria-labelledby="h-method">
            <h2 id="h-method"><span className="stepn">3</span>Shipping method</h2>
            <label className="opt-card is-on"><input type="radio" name="ship" value="standard" defaultChecked /><span className="opt-card__t"><b>Standard delivery</b><small>{shipText}</small></span><Icon name="truck" /></label>
          </section>

          <section className="co-sec panel" aria-labelledby="h-pay">
            <h2 id="h-pay"><span className="stepn">4</span>Payment method</h2>
            {usable.length ? (
              <div className="paym" role="radiogroup" aria-labelledby="h-pay">
                {options.map((o) => (
                  <div key={o.id} className={"pm" + (o.available ? "" : " pm--off") + (pay === o.id ? " is-on" : "")}>
                    <label className="opt-card">
                      <input type="radio" name="pay" value={o.id} checked={pay === o.id} disabled={!o.available} onChange={() => setPay(o.id)} />
                      <span className="opt-card__t"><b>{TITLE[o.id][0]}</b><small>{o.available ? TITLE[o.id][1] : "Not available yet – coming soon."}</small></span>
                      {o.id === "online" && o.available ? <span className="pill pill--ok"><Icon name="lock" size={14} />Secure</span> : <Icon name={o.id === "cod" ? "cash" : o.id === "bank" ? "bank" : "card"} />}
                    </label>
                    {o.available && pay === o.id && (
                      <div className="pm__info">
                        {o.id === "online" && <>
                          <p className="pm__nets"><b>PayFast</b> · Visa · Mastercard · JazzCash · Easypaisa · bank account</p>
                          <p><Icon name="shield" size={18} />After you place the order you go to <b>PayFast’s secure payment page</b> (a State Bank of Pakistan-licensed gateway) to pay. Your card details are entered there only: Zeekaboo never sees or stores them. Your order is marked <b>Paid</b> only after PayFast confirms the payment.</p>
                        </>}
                        {o.id === "cod" && <p>Pay in cash to the rider when your order arrives. Your order is confirmed straight away; payment shows as <b>Unpaid</b> until it is collected.</p>}
                        {o.id === "bank" && <>
                          <p>Send the order total to one of these accounts, with your order number as the reference:</p>
                          <pre className="bankinfo">{boot.bankAccounts}</pre>
                          <p>After placing the order you can add the transaction ID or a screenshot on your order page. Payment shows as <b>Unpaid</b> until we check it.</p>
                        </>}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            ) : <div className="notice notice--err"><p>Online ordering is paused right now. Please try again later or contact us.</p></div>}
          </section>
        </div>

        <aside className="co__sum panel" aria-labelledby="h-sum">
          <h2 id="h-sum">Your order</h2>
          {quoteErr ? <>
            <div className="notice notice--err" role="alert"><p>{quoteErr}</p></div>
            <div className="co-actions"><button className="btn btn--ghost" type="button" onClick={refresh}>Try again</button><button className="btn btn--pink" type="button" onClick={openCart}>Edit cart</button></div>
          </> : !quote ? <div className="skel" style={{ height: 240 }} aria-label="Working out your total" /> : <>
            <ul className="sum__lines">
              {quote.lines.map((l) => { const i = info[l.id]; return (
                <li key={l.id}>
                  <span className="sum__pic"><ProductPicture image={l.image || i?.image} art={i?.art || "gift"} color={i?.color || "pink"} size={56} /><span className="sum__q">{l.qty}</span></span>
                  <span className="sum__name"><b>{l.name}</b><small>{l.qty} × {rs(l.price)}</small></span>
                  <span className="sum__amt">{rs(l.price * l.qty)}</span>
                </li>); })}
            </ul>
            {stockIssues.map((l) => <div key={l.id} className="notice notice--err"><p>{l.stock > 0 ? `Only ${l.stock} of "${l.name}" left.` : `"${l.name}" is out of stock.`} Please update your cart.</p></div>)}
            <div className="coupon">
              <label className="sr" htmlFor="c-code">Discount code</label>
              <input id="c-code" className="input" placeholder="Discount code" maxLength={40} value={couponInput} onChange={(e) => setCouponInput(e.target.value)}
                onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); setCoupon(couponInput.trim().toUpperCase()); } }} />
              <button className="btn btn--ink" type="button" onClick={() => setCoupon(couponInput.trim().toUpperCase())}>{coupon ? "Change" : "Apply"}</button>
            </div>
            {quote.couponError ? <p className="sum__msg sum__msg--err" role="alert">{quote.couponError}</p> : coupon && quote.discount ? <p className="sum__msg sum__msg--ok"><Icon name="check" size={16} weight={3} />Code {coupon} applied</p> : null}
            <dl className="sum__tot">
              <div><dt>Subtotal</dt><dd>{rs(quote.subtotal)}</dd></div>
              {quote.discount > 0 && <div className="sum__disc"><dt>Discount</dt><dd>− {rs(quote.discount)}</dd></div>}
              <div><dt>Shipping (standard, {f.city})</dt><dd>{quote.deliveryFee ? rs(quote.deliveryFee) : "Free"}</dd></div>
              <div className="sum__grand"><dt>Total</dt><dd>{rs(quote.total)}</dd></div>
            </dl>
            {D.freeOver > 0 && quote.deliveryFee > 0 && <p className="sum__free"><Icon name="gift" size={18} />Add {rs(D.freeOver - (quote.subtotal - quote.discount))} more for free delivery!</p>}
            <button className={"btn btn--pink btn--lg btn--block" + (busy ? " is-busy" : "")} type="submit" disabled={busy || !usable.length || stockIssues.length > 0}>
              {busy ? (method === "payfast" ? "Taking you to PayFast…" : "Placing your order…") : method === "payfast" ? `Continue to pay ${rs(quote.total)}` : "Place order"}
            </button>
            <p className="sum__note">{method === "payfast" ? "You will go to PayFast’s secure page to pay. We never see your card details." : method === "bank" ? "After placing the order you will see our account details again on your order page." : "Pay in cash when your order arrives."}</p>
            {formErr && <div className="notice notice--err" role="alert"><p>{formErr}</p></div>}
            <button className="linkbtn sum__edit" type="button" onClick={openCart}>Edit cart</button>
          </>}
        </aside>
      </form>
    </div>
  );
}
