"use client";
// "What our customers say": published reviews (Admin → Customers → Reviews) in a sliding row; the average is shown
// only when at least 3 reviews have stars. While no review is published yet, 10 clearly marked SAMPLE reviews preview
// the section (src/lib/site.ts → sampleReviews). Below: "Share your feedback" – saved, shown only after the owner publishes it.
import { useState } from "react";
import type { Boot, HomeData, Review } from "@/lib/types";
import { SITE } from "@/lib/site";
import { url } from "@/lib/addresses";
import { api } from "@/lib/api";
import { Icon } from "@/components/ui/Icon";
import { RailArrows, useRail } from "@/components/ui/Rail";

const SAMPLES: Omit<Review, "review_date">[] = [
  { name: "Ayesha", place: "Karachi", rating: 5, title: "My daughter loves it", text: "Good quality and bright colours. It arrived well packed and she has played with it every day since." },
  { name: "Bilal", place: "Lahore", rating: 5, title: "Great gift", text: "Bought it for my nephew's birthday. Easy to order and it looked exactly like the pictures." },
  { name: "Sana", place: "Islamabad", rating: 4, title: "Nice and sturdy", text: "Well made and safe for small hands. Delivery took a few days to our city, which was fine." },
  { name: "Usman", place: "Karachi", rating: 5, title: "Kids are busy for hours", text: "Keeps both of my children busy and away from screens. Very happy with this toy." },
  { name: "Hira", place: "Faisalabad", rating: 5, title: "Lovely packaging", text: "The toy came in a neat box, perfect for gifting. Will order again for Eid." },
  { name: "Fahad", place: "Rawalpindi", rating: 4, title: "Good value", text: "Good quality for the price. My son learnt the colours and shapes while playing." },
  { name: "Maryam", place: "Karachi", rating: 5, title: "Fast delivery", text: "Ordered in the morning and it reached us the next day. The toy is soft and cute." },
  { name: "Hamza", place: "Multan", rating: 5, title: "Exactly as shown", text: "Same as the photos on the website. Checkout was simple and the team answered my question quickly." },
  { name: "Zainab", place: "Peshawar", rating: 4, title: "Fun for the family", text: "We play with it together in the evenings. Instructions were clear and easy to follow." },
  { name: "Ali", place: "Hyderabad", rating: 5, title: "Will buy again", text: "Smooth ordering and nice quality. My twins love it and already asked for another one." },
];

function sampleList(home: HomeData | null, today: string): Review[] {
  const seen = new Set<string>(); const prods: NonNullable<HomeData["all"]> = [];
  [home?.all, home?.fresh, home?.featured, home?.best, home?.recent].forEach((L) => (L || []).forEach((p) => { if (!seen.has(p.slug)) { seen.add(p.slug); prods.push(p); } }));
  const withPic = prods.filter((p) => p.images[0]).concat(prods.filter((p) => !p.images[0]));
  const t0 = new Date(today).getTime();
  return SAMPLES.map((r, i) => {
    const p = withPic.length ? withPic[i % withPic.length] : null;
    return { ...r, sample: true, review_date: new Date(t0 - (3 + i * 6) * 86400000).toISOString().slice(0, 10), product_slug: p?.slug || "", product_name: p?.name || "", product_image: p?.images[0]?.small || "" };
  });
}

export function Stars({ n, size = 16 }: { n: number; size?: number }) {
  return <span className="stars" role="img" aria-label={`${n} out of 5 stars`}>{[1, 2, 3, 4, 5].map((i) => <Icon key={i} name="star" size={size} className={i <= n ? "" : "off"} />)}</span>;
}
const day = (s?: string) => { if (!s) return ""; const d = new Date(s + "T00:00:00"); return Number.isNaN(d.getTime()) ? "" : d.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" }); };
const initials = (n: string) => n.split(/\s+/).map((w) => w[0]).join("").slice(0, 2).toUpperCase();

function ReviewForm({ onDone }: { onDone?(): void }) {
  const [rating, setRating] = useState(0);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [busy, setBusy] = useState(false);
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = e.currentTarget; const v = Object.fromEntries(new FormData(f)) as Record<string, string>;
    if (!rating) return setMsg({ ok: false, text: "Please choose 1 to 5 stars." });
    if ((v.name || "").trim().length < 2) return setMsg({ ok: false, text: "Please enter your name." });
    if ((v.text || "").trim().length < 5) return setMsg({ ok: false, text: "Please write a few words about your experience." });
    setBusy(true); setMsg(null);
    try {
      await api("/reviews", { method: "POST", body: { ...v, rating } });
      f.reset(); setRating(0);
      setMsg({ ok: true, text: "Thank you! Your review was sent. It will appear here after we have checked it." });
      onDone?.();
    } catch (err) { setMsg({ ok: false, text: (err as Error).message || "Sorry, your review could not be sent. Please try again." }); }
    setBusy(false);
  }
  return (
    <form className="revform panel" id="revForm" onSubmit={submit} noValidate>
      <h3>Share your feedback</h3>
      <p className="muted">Bought from Zeekaboo? Tell other parents what you think. Reviews appear after we check them.</p>
      <fieldset className="revform__stars"><legend>Your rating *</legend>
        {[1, 2, 3, 4, 5].map((n) => (
          <button key={n} type="button" className={n <= rating ? "on" : ""} aria-pressed={n === rating} onClick={() => setRating(n)} aria-label={`${n} star${n > 1 ? "s" : ""}`}><Icon name="star" size={30} /></button>
        ))}
      </fieldset>
      <div className="grid2">
        <div className="field"><label htmlFor="rfName">Your name *</label><input id="rfName" name="name" maxLength={80} autoComplete="name" required /></div>
        <div className="field"><label htmlFor="rfPlace">City <span className="opt">(optional)</span></label><input id="rfPlace" name="place" maxLength={80} autoComplete="address-level2" /></div>
      </div>
      <div className="field"><label htmlFor="rfTitle">Title <span className="opt">(optional)</span></label><input id="rfTitle" name="title" maxLength={100} placeholder="e.g. My daughter loves it" /></div>
      <div className="field"><label htmlFor="rfText">Your review *</label><textarea id="rfText" name="text" maxLength={600} rows={4} required /></div>
      <div className="field"><label htmlFor="rfOrder">Order number <span className="opt">(optional)</span></label><input id="rfOrder" name="order_number" maxLength={40} placeholder="ZK-…" /><p className="hint">Helps us mark your review as a verified purchase.</p></div>
      <input type="text" name="website" tabIndex={-1} autoComplete="off" className="hp" aria-hidden="true" />
      <div className="revform__actions">
        <button className={"btn btn--pink" + (busy ? " is-busy" : "")} type="submit" disabled={busy}>{busy ? "Sending…" : "Send review"}</button>
        <p className={"revform__msg" + (msg ? (msg.ok ? " ok" : " err") : "")} role="status">{msg?.text}</p>
      </div>
    </form>
  );
}

export function Reviews({ boot, home, today }: { boot: Boot; home: HomeData | null; today: string }) {
  const [formOpen, setFormOpen] = useState(false);
  const real = boot.reviews || [];
  const sample = !real.length && SITE.sampleReviews;
  const list = sample ? sampleList(home, today) : real;
  const rail = useRail(5000);
  const sum = boot.reviewSummary;
  const toggle = <button className={list.length ? "btn btn--ghost btn--sm" : "btn btn--pink"} type="button" aria-controls="revForm" aria-expanded={formOpen} onClick={() => setFormOpen((o) => !o)}>{formOpen ? "Close" : "Write a review"}</button>;

  return (
    <section className="band band--pink reviews" aria-labelledby="revH" {...rail.sectionProps}>
      <div className="blobs" style={{ ["--b1" as string]: "#FFD3E0", ["--b2" as string]: "#FFE6A3" }}><i /><i /></div>
      <div className="wrap">
        <div className="sechead reveal">
          <div>
            <span className="kicker">Customer reviews</span><h2 id="revH">What our customers say</h2>
            {!list.length ? <p>We are new online – be one of the first families to share your experience with Zeekaboo.</p>
              : sample ? <p className="rev__note"><b>Sample reviews</b> – shown to preview this section. They are not from real customers; real reviews will appear here once they are published.</p>
                : sum ? <p className="rev__sum"><Stars n={Math.round(sum.average)} /><b>{sum.average.toFixed(1)}/5</b> based on {sum.count} {sum.count === 1 ? "review" : "reviews"}</p>
                  : <p>Messages from families who shopped with us.</p>}
          </div>
          <div className="rev__tools">{toggle}{list.length > 1 && <RailArrows label="reviews" onPrev={() => { rail.hold(); rail.go(-1); }} onNext={() => { rail.hold(); rail.go(1); }} />}</div>
        </div>
        {list.length > 0 && (
          <div className="rail rev__track" tabIndex={0} aria-label={sample ? "Sample reviews" : "Customer reviews"} {...rail.trackProps}>
            {list.map((r, i) => {
              const link = r.product_slug ? url.product(r.product_slug) : "";
              return (
                <figure key={r.id || i} className={"rev" + (r.sample ? " rev--sample" : "")}>
                  {r.sample && <span className="rev__sample">Sample review</span>}
                  {r.product_image && link
                    ? <a className="rev__pic" href={link} tabIndex={-1} aria-hidden="true"><img src={r.product_image} alt="" loading="lazy" decoding="async" /></a>
                    : <div className="rev__pic rev__pic--q" aria-hidden="true">“</div>}
                  <div className="rev__body">
                    <div className="rev__top">{r.rating ? <Stars n={r.rating} /> : <span />}{r.review_date && <time dateTime={r.review_date}>{day(r.review_date)}</time>}</div>
                    {r.title && <h3>{r.title}</h3>}
                    <blockquote>{r.text}</blockquote>
                    <figcaption>
                      <span className="rev__av" aria-hidden="true">{initials(r.name)}</span>
                      <span><b>{r.name}{r.verified && !r.sample && <span className="rev__ver" title="Verified purchase"><Icon name="check" size={13} weight={3.4} /><span className="sr">Verified purchase</span></span>}</b>{r.place && <small>{r.place}</small>}</span>
                    </figcaption>
                    {r.product_name && link && <a className="rev__prod" href={link}>{r.product_name}</a>}
                  </div>
                </figure>
              );
            })}
          </div>
        )}
        <div hidden={!formOpen}><ReviewForm /></div>
      </div>
    </section>
  );
}
