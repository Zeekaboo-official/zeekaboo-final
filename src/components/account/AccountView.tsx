"use client";
// My account: My orders, Addresses (add, edit, delete, default) and Profile & password. /account?tab=orders|addresses|profile
// Not logged in → the login page, which comes back here afterwards.
import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { api } from "@/lib/api";
import { useLists } from "@/lib/lists";
import { rs } from "@/lib/format";
import { useBoot, useStore } from "@/lib/store";
import type { Customer, CustomerAddress } from "@/lib/types";
import { Icon } from "@/components/ui/Icon";
import { errText, Field, MsgBox, type Msg } from "./shared";

const STATUS: Record<string, string> = { pending: "Placed", confirmed: "Confirmed", packed: "Packed", shipped: "On the way", delivered: "Delivered", cancelled: "Cancelled" };
const PAY: Record<string, string> = { unpaid: "Not paid yet", awaiting_verification: "Checking payment", paid: "Paid", failed: "Payment failed", refunded: "Refunded" };
const TABS = [["orders", "My orders", "box"], ["addresses", "Addresses", "pin"], ["profile", "Profile & password", "user"]] as const;
type Tab = (typeof TABS)[number][0];
interface OrderRow { number: string; token: string; created_at: string; items: number; total: number; status: string; payment_status: string }
const date = (d: string) => new Date(d).toLocaleDateString("en-PK", { dateStyle: "medium" });

export function AccountView() {
  const router = useRouter();
  const { resync } = useLists();
  const sp = useSearchParams();
  const tabParam = sp.get("tab");
  const tab: Tab = TABS.some(([k]) => k === tabParam) ? (tabParam as Tab) : "orders";
  const [me, setMe] = useState<{ customer: Customer; addresses: CustomerAddress[] } | null>(null);

  useEffect(() => {
    api<{ customer: Customer | null; addresses: CustomerAddress[] }>("/account/me").then((m) => {
      if (!m.customer) router.replace("/login?next=" + encodeURIComponent("/account" + (tabParam ? "?tab=" + tabParam : "")));
      else setMe({ customer: m.customer, addresses: m.addresses || [] });
    }).catch(() => setMe(null));
  }, [router, tabParam]);

  async function logout() { await api("/account/logout", { method: "POST" }).catch(() => {}); resync(); router.replace("/"); router.refresh(); }

  if (!me) return <div className="acct-load"><div className="skel" style={{ height: 52, maxWidth: 420 }} /><div className="skel" style={{ height: 280, marginTop: 20 }} aria-label="Loading your account" /></div>;
  return (
    <>
      <div className="acct-head">
        <p className="acct-hi">Hi, <b>{me.customer.name.split(" ")[0]}</b>! <span>{me.customer.email}</span></p>
        <button className="btn btn--ghost btn--sm" type="button" onClick={logout}><Icon name="logout" size={18} />Log out</button>
      </div>
      <nav className="acct-tabs" aria-label="My account">
        {TABS.map(([k, label, ic]) => <a key={k} className={"chip" + (k === tab ? " is-on" : "")} href={"/account?tab=" + k} aria-current={k === tab ? "page" : undefined}><Icon name={ic} size={18} />{label}</a>)}
      </nav>
      {tab === "orders" && <Orders />}
      {tab === "addresses" && <Addresses initial={me.addresses} />}
      {tab === "profile" && <Profile c={me.customer} />}
    </>
  );
}

function Orders() {
  const [items, setItems] = useState<OrderRow[] | null>(null); const [err, setErr] = useState("");
  useEffect(() => { api<{ items: OrderRow[] }>("/account/orders").then((r) => setItems(r.items)).catch((e) => setErr(errText(e))); }, []);
  if (err) return <div className="notice notice--err" role="alert"><p>{err}</p></div>;
  if (!items) return <div className="skel" style={{ height: 220 }} aria-label="Loading your orders" />;
  if (!items.length) return (
    <div className="panel empty">
      <h2>No orders yet</h2><p>Orders you place while logged in will show here.</p>
      <div className="actions"><a className="btn btn--pink" href="/shop">Shop toys</a></div>
    </div>
  );
  return (
    <div className="panel acct-orders">
      <table className="table">
        <thead><tr><th>Order</th><th>Date</th><th>Items</th><th>Total</th><th>Status</th><th><span className="sr">Open</span></th></tr></thead>
        <tbody>
          {items.map((o) => (
            <tr key={o.number}>
              <td data-l="Order"><b>{o.number}</b></td><td data-l="Date">{date(o.created_at)}</td><td data-l="Items">{o.items || 0}</td><td data-l="Total">{rs(o.total)}</td>
              <td data-l="Status"><span className={`st st--${o.status}`}>{STATUS[o.status] || o.status}</span><small className="acct-pay">{PAY[o.payment_status] || ""}</small></td>
              <td><a className="btn btn--ghost btn--sm" href={`/order/${encodeURIComponent(o.number)}?t=${encodeURIComponent(o.token)}`}>View</a></td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function Addresses({ initial }: { initial: CustomerAddress[] }) {
  const boot = useBoot();
  const { toast } = useStore();
  const cities = boot.settings.cities && boot.settings.cities.length ? boot.settings.cities : ["Karachi"];
  const [items, setItems] = useState(initial);
  const [edit, setEdit] = useState<CustomerAddress | null>(null);
  const blank = useCallback((n: number) => ({ label: "Home", name: "", phone: "", city: cities.includes("Karachi") ? "Karachi" : cities[0], address: "", is_default: !n }), [cities]);
  const [v, setV] = useState(blank(initial.length));
  const [msg, setMsg] = useState<Msg>(null); const [busy, setBusy] = useState(false);
  const armed = useRef<{ id: number; at: number } | null>(null);

  const startEdit = (a: CustomerAddress | null) => { setEdit(a); setMsg(null); setV(a ? { label: a.label, name: a.name, phone: a.phone, city: a.city, address: a.address, is_default: a.is_default } : blank(items.length)); };
  // Two-click delete without a browser pop-up
  async function del(id: number) {
    const now = Date.now();
    if (!armed.current || armed.current.id !== id || now - armed.current.at > 4000) { armed.current = { id, at: now }; toast("Click Delete again to remove this address"); return; }
    armed.current = null;
    try { const r = await api<{ items: CustomerAddress[] }>("/account/addresses/" + id, { method: "DELETE" }); toast("Address deleted"); setItems(r.items); if (edit?.id === id) startEdit(null); }
    catch (e) { toast(errText(e)); }
  }
  async function save(e: FormEvent) {
    e.preventDefault(); setBusy(true); setMsg(null);
    try {
      const r = await api<{ items: CustomerAddress[] }>("/account/addresses" + (edit ? "/" + edit.id : ""), { method: edit ? "PUT" : "POST", body: v });
      toast("Address saved"); setItems(r.items); setEdit(null); setV(blank(r.items.length));
    } catch (err) { setMsg({ ok: false, text: errText(err) }); }
    setBusy(false);
  }
  const set = (k: keyof typeof v) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => setV({ ...v, [k]: e.target.value });

  return (
    <div className="acct-grid">
      <div className="addr-list">
        {items.length ? items.map((x) => (
          <div key={x.id} className={"panel addr" + (edit?.id === x.id ? " is-edit" : "")}>
            <div className="addr__top"><b>{x.label}</b>{x.is_default && <span className="pill pill--ok">Default</span>}</div>
            <p>{x.name} · {x.phone}<br />{x.address}, {x.city}</p>
            <div className="addr__btns"><button className="btn btn--ghost btn--sm" type="button" onClick={() => startEdit(x)}>Edit</button><button className="linkbtn addr__del" type="button" onClick={() => del(x.id)}>Delete</button></div>
          </div>
        )) : <div className="panel addr"><p>No saved addresses yet. Add one and it will be filled in for you at checkout.</p></div>}
      </div>
      <form className="panel addr-form" onSubmit={save} noValidate>
        <h2>{edit ? "Edit address" : "Add an address"}</h2>
        <Field id="aLabel" label="Label" maxLength={40} placeholder="Home, Office…" value={v.label} onChange={set("label")} />
        <Field id="aName" label="Full name" autoComplete="name" maxLength={80} required value={v.name} onChange={set("name")} />
        <Field id="aPhone" label="Mobile number" type="tel" inputMode="tel" placeholder="03xx xxxxxxx" required value={v.phone} onChange={set("phone")} />
        <div className="field"><label htmlFor="aCity">City</label><select id="aCity" value={v.city} onChange={set("city")}>{cities.map((c) => <option key={c}>{c}</option>)}</select></div>
        <div className="field"><label htmlFor="aAddr">Full address</label><textarea id="aAddr" maxLength={300} placeholder="House no., street, area, landmark" required value={v.address} onChange={set("address")} /></div>
        <label className="check"><input type="checkbox" checked={v.is_default} onChange={(e) => setV({ ...v, is_default: e.target.checked })} /> Use as my default address</label>
        <div className="addr__btns">
          <button className={"btn btn--pink" + (busy ? " is-busy" : "")} type="submit" disabled={busy}>{busy ? "Saving…" : edit ? "Save address" : "Add address"}</button>
          {edit && <button className="btn btn--ghost" type="button" onClick={() => startEdit(null)}>Cancel</button>}
        </div>
        <MsgBox msg={msg} />
      </form>
    </div>
  );
}

function Profile({ c }: { c: Customer }) {
  const [name, setName] = useState(c.name); const [phone, setPhone] = useState(c.phone || "");
  const [pm, setPm] = useState<Msg>(null); const [pBusy, setPBusy] = useState(false);
  const [cur, setCur] = useState(""); const [nw, setNw] = useState("");
  const [wm, setWm] = useState<Msg>(null); const [wBusy, setWBusy] = useState(false);
  async function saveProfile(e: FormEvent) {
    e.preventDefault(); setPBusy(true);
    try { await api("/account/profile", { method: "PUT", body: { name, phone } }); setPm({ ok: true, text: "Saved" }); } catch (err) { setPm({ ok: false, text: errText(err) }); }
    setPBusy(false);
  }
  async function savePassword(e: FormEvent) {
    e.preventDefault();
    if (nw.length < 8) return setWm({ ok: false, text: "New password must be at least 8 characters." });
    setWBusy(true);
    try { await api("/account/password", { method: "PUT", body: { current: cur, next: nw } }); setCur(""); setNw(""); setWm({ ok: true, text: "Password changed" }); } catch (err) { setWm({ ok: false, text: errText(err) }); }
    setWBusy(false);
  }
  return (
    <div className="acct-grid">
      <form className="panel addr-form" onSubmit={saveProfile} noValidate>
        <h2>Your details</h2>
        <Field id="pName" label="Full name" autoComplete="name" maxLength={80} required value={name} onChange={(e) => setName(e.target.value)} />
        <Field id="pPhone" label="Mobile number" type="tel" inputMode="tel" placeholder="03xx xxxxxxx" value={phone} onChange={(e) => setPhone(e.target.value)} />
        <Field id="pEmail" label="Email" type="email" disabled value={c.email} hint="To change your email, please contact us." readOnly />
        <button className={"btn btn--pink" + (pBusy ? " is-busy" : "")} type="submit" disabled={pBusy}>{pBusy ? "Saving…" : "Save details"}</button>
        <MsgBox msg={pm} />
      </form>
      <form className="panel addr-form" onSubmit={savePassword} noValidate>
        <h2>Change password</h2>
        <Field id="pw0" label="Current password" type="password" autoComplete="current-password" required value={cur} onChange={(e) => setCur(e.target.value)} />
        <Field id="pw1" label="New password" type="password" autoComplete="new-password" required minLength={8} hint="At least 8 characters." value={nw} onChange={(e) => setNw(e.target.value)} />
        <button className={"btn btn--pink" + (wBusy ? " is-busy" : "")} type="submit" disabled={wBusy}>{wBusy ? "Saving…" : "Change password"}</button>
        <MsgBox msg={wm} />
      </form>
    </div>
  );
}
