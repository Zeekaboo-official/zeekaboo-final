"use client";
// "Send us a message" (POST /api/contact). Messages appear in Admin → Customers → Messages. The hidden "website"
// field catches spam bots.
import { useState, type FormEvent } from "react";
import { api, ShopError } from "@/lib/api";
import { Icon } from "@/components/ui/Icon";

type V = { name: string; email: string; phone: string; subject: string; message: string; website: string };
const EMPTY: V = { name: "", email: "", phone: "", subject: "", message: "", website: "" };

function check(v: V) {
  const e: Partial<Record<keyof V, string>> = {};
  if (v.name.trim().length < 2) e.name = "Please enter your full name.";
  if (!/^[^\s@<>"']+@[^\s@<>"']+\.[^\s@<>"']{2,}$/.test(v.email.trim())) e.email = "Please enter a valid email address.";
  if (v.phone.trim() && !/^[+\d][\d\s-]{6,19}$/.test(v.phone.trim())) e.phone = "Please enter a valid phone number, or leave it empty.";
  if (v.subject.trim().length < 3) e.subject = "Please enter a subject.";
  if (v.message.trim().length < 10) e.message = "Please write a message of at least 10 characters.";
  return e;
}

export function ContactForm() {
  const [v, setV] = useState<V>(EMPTY);
  const [errs, setErrs] = useState<Partial<Record<keyof V, string>>>({});
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault(); if (busy) return;
    const x = check(v); setErrs(x);
    const firstBad = Object.keys(x)[0];
    if (firstBad) { setMsg({ ok: false, text: "Please check the highlighted fields." }); (e.currentTarget.elements.namedItem(firstBad) as HTMLElement | null)?.focus(); return; }
    setBusy(true); setMsg(null);
    const body = Object.fromEntries(Object.entries(v).map(([k, s]) => [k, k === "website" ? s : s.trim()]));
    try {
      await api("/contact", { method: "POST", body });
      setMsg({ ok: true, text: `Thank you, ${body.name.split(" ")[0]}! Your message has been sent. We will reply to ${body.email} soon.` });
      setV(EMPTY);
    } catch (err) {
      const s = err instanceof ShopError ? err : null;
      if (s?.fields) setErrs(s.fields as Partial<Record<keyof V, string>>);
      setMsg({ ok: false, text: s?.message || "Sorry, your message could not be sent. Please try again or WhatsApp us." });
    }
    setBusy(false);
  }

  const f = (k: keyof V, label: string, props: React.InputHTMLAttributes<HTMLInputElement> = {}) => (
    <div className="field">
      <label htmlFor={"ct-" + k}>{label}</label>
      <input id={"ct-" + k} name={k} value={v[k]} onChange={(e) => setV({ ...v, [k]: e.target.value })} aria-invalid={errs[k] ? true : undefined} aria-describedby={errs[k] ? `ct-${k}-err` : undefined} {...props} />
      {errs[k] && <p className="err" id={`ct-${k}-err`}>{errs[k]}</p>}
    </div>
  );

  return (
    <form className="panel cform" onSubmit={submit} noValidate>
      <h2>Send us a message</h2>
      <p className="hint">Fields marked * are required.</p>
      <div className="grid2">{f("name", "Full name *", { autoComplete: "name", maxLength: 120, required: true })}{f("email", "Email address *", { type: "email", autoComplete: "email", inputMode: "email", maxLength: 190, required: true })}</div>
      <div className="grid2">{f("phone", "Phone number", { type: "tel", autoComplete: "tel", inputMode: "tel", maxLength: 30, placeholder: "03xx xxxxxxx" })}{f("subject", "Subject *", { maxLength: 150, required: true })}</div>
      <div className="field">
        <label htmlFor="ct-message">Message *</label>
        <textarea id="ct-message" name="message" rows={6} maxLength={4000} required value={v.message} onChange={(e) => setV({ ...v, message: e.target.value })} aria-invalid={errs.message ? true : undefined} aria-describedby={errs.message ? "ct-message-err" : undefined} />
        {errs.message && <p className="err" id="ct-message-err">{errs.message}</p>}
      </div>
      <input className="hp" type="text" name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" value={v.website} onChange={(e) => setV({ ...v, website: e.target.value })} />
      {msg && <div className={"notice " + (msg.ok ? "notice--ok" : "notice--err")} role="status"><Icon name={msg.ok ? "check" : "alert"} size={18} /><p>{msg.text}</p></div>}
      <button className={"btn btn--pink btn--lg" + (busy ? " is-busy" : "")} type="submit" disabled={busy}><Icon name="mail" size={18} />{busy ? "Sending…" : "Send message"}</button>
    </form>
  );
}
