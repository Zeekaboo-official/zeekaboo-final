"use client";
// "Write a review" on the product page. Reviews are saved for the shop to check and appear once published in the
// admin panel (Admin → Customers → Reviews), so every review shown is a real one.
import { useState, type FormEvent } from "react";
import { api } from "@/lib/api";
import { errText, MsgBox, type Msg } from "@/components/account/shared";
import { Icon } from "@/components/ui/Icon";

export function ReviewForm({ slug, name }: { slug: string; name: string }) {
  const [open, setOpen] = useState(false);
  const [rating, setRating] = useState(0);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<Msg>(null);
  const [done, setDone] = useState(false);

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const body = Object.fromEntries(f.entries()) as Record<string, string>;
    if (!rating) return setMsg({ ok: false, text: "Please choose 1 to 5 stars." });
    if ((body.name || "").trim().length < 2) return setMsg({ ok: false, text: "Please enter your name." });
    if ((body.text || "").trim().length < 5) return setMsg({ ok: false, text: "Please write a few words about the toy." });
    setBusy(true); setMsg(null);
    try {
      await api("/reviews", { method: "POST", body: { ...body, rating, product: slug } });
      setDone(true);
    } catch (err) { setMsg({ ok: false, text: errText(err) }); } finally { setBusy(false); }
  }

  if (done) return <div className="notice notice--ok" role="status"><Icon name="check" size={18} /><p>Thank you! Your review of {name} has been sent. It will appear here once our team has checked it.</p></div>;
  if (!open) return <button type="button" className="btn btn--ghost" onClick={() => setOpen(true)}><Icon name="star" size={18} />Write a review</button>;
  return (
    <form className="rvform" onSubmit={submit} noValidate>
      <h3>Review {name}</h3>
      <fieldset className="rvform__stars">
        <legend>Your rating</legend>
        {[1, 2, 3, 4, 5].map((n) => (
          <label key={n} className={n <= rating ? "on" : ""}>
            <input type="radio" name="stars" value={n} checked={rating === n} onChange={() => setRating(n)} />
            <svg width="28" height="28" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.8l2.8 5.8 6.3.9-4.6 4.4 1.1 6.3L12 17.2l-5.6 3 1.1-6.3L2.9 9.5l6.3-.9z" fill="currentColor" /></svg>
            <span className="sr">{n} star{n === 1 ? "" : "s"}</span>
          </label>
        ))}
      </fieldset>
      <div className="rvform__row">
        <div className="field"><label htmlFor="rv-name">Your name</label><input id="rv-name" name="name" maxLength={80} autoComplete="given-name" required /></div>
        <div className="field"><label htmlFor="rv-place">City <small>(optional)</small></label><input id="rv-place" name="place" maxLength={80} autoComplete="address-level2" /></div>
      </div>
      <div className="field"><label htmlFor="rv-title">Title <small>(optional)</small></label><input id="rv-title" name="title" maxLength={100} /></div>
      <div className="field"><label htmlFor="rv-text">Your review</label><textarea id="rv-text" name="text" rows={4} maxLength={600} required /></div>
      <div className="field"><label htmlFor="rv-order">Order number <small>(optional – shows “Verified purchase”)</small></label><input id="rv-order" name="order_number" maxLength={40} placeholder="ZK-…" /></div>
      <input type="text" name="website" tabIndex={-1} autoComplete="off" className="hp" aria-hidden="true" />
      <div aria-live="polite"><MsgBox msg={msg} /></div>
      <div className="rvform__go">
        <button className={"btn btn--pink" + (busy ? " is-busy" : "")} type="submit" disabled={busy}>{busy ? "Sending…" : "Send review"}</button>
        <button className="btn btn--ghost" type="button" onClick={() => setOpen(false)}>Cancel</button>
      </div>
    </form>
  );
}
