"use client";
// Newsletter sign-up (POST /api/newsletter). The hidden "website" field catches spam bots.
import { useRef, useState } from "react";
import { api } from "@/lib/api";

export function Newsletter({ button }: { button: string }) {
  const [email, setEmail] = useState("");
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const last = useRef("");
  const hp = useRef<HTMLInputElement>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (busy) return;
    const v = email.trim().toLowerCase();
    if (!/^[^\s@<>"']+@[^\s@<>"']+\.[^\s@<>"']{2,}$/.test(v)) return setMsg({ ok: false, text: "Please enter a valid email address, like name@example.com." });
    if (v === last.current) return setMsg({ ok: true, text: "You are already subscribed with this email. Thank you!" });
    setBusy(true);
    try {
      const r = await api<{ already: boolean }>("/newsletter", { method: "POST", body: { email: v, website: hp.current?.value || "" } });
      last.current = v; setEmail("");
      setMsg({ ok: true, text: r.already ? "You are already on our list. Thank you!" : "Thank you for subscribing! You will hear about new toys and offers first." });
    } catch (err) { setMsg({ ok: false, text: (err as Error).message || "Sorry, something went wrong. Please try again." }); }
    setBusy(false);
  }

  return (
    <form className="news__f" id="newsletter" onSubmit={submit} noValidate>
      <label className="sr" htmlFor="newsEmail">Email address</label>
      <div className="news__row">
        <input id="newsEmail" name="email" type="email" inputMode="email" autoComplete="email" placeholder="Enter your email address" maxLength={190} required
          value={email} onChange={(e) => { setEmail(e.target.value); if (msg && !msg.ok) setMsg(null); }} aria-invalid={msg && !msg.ok ? true : undefined} aria-describedby="newsMsg" />
        <button className={"btn btn--pink" + (busy ? " is-busy" : "")} type="submit" disabled={busy}>{busy ? "Subscribing…" : button}</button>
      </div>
      <input ref={hp} className="hp" type="text" name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" />
      <p id="newsMsg" className={"news__msg" + (msg ? (msg.ok ? " ok" : " err") : "")} role="status" aria-live="polite">{msg?.text}</p>
    </form>
  );
}
