"use client";
// Product photos: big photo with previous / next arrows, swipe on phones, thumbnails, and a full-screen viewer
// (click the photo): ← → keys, swipe, thumbnails, click to zoom 2× and move the pointer to look around, Esc to close.
// Products without photos show their illustration, labelled as one (never a photo of a different toy).
import { useCallback, useEffect, useRef, useState } from "react";
import type { Product } from "@/lib/types";
import { tint } from "@/lib/art";
import { Art } from "@/components/ui/Art";
import { Icon } from "@/components/ui/Icon";

const badgeClass = (b: string) => (b === "Sale" ? "badge badge--sale" : b === "New" ? "badge badge--new" : "badge");

export function Gallery({ p }: { p: Product }) {
  const imgs = p.images || [];
  const [cur, setCur] = useState(0);
  const [viewer, setViewer] = useState(false);
  const n = imgs.length;
  const show = useCallback((i: number) => setCur(((i % n) + n) % n), [n]);
  const thumbs = useRef<HTMLDivElement>(null);
  const swipe = useRef<{ x: number; moved: boolean } | null>(null);

  useEffect(() => { thumbs.current?.children[cur]?.scrollIntoView({ block: "nearest", inline: "nearest" }); }, [cur]);
  // load the other photos once the page is shown, so switching is instant
  useEffect(() => { const t = setTimeout(() => imgs.slice(1, 5).forEach((im) => { new Image().src = im.large; }), 1200); return () => clearTimeout(t); }, [imgs]);

  const badges = <div className="gal__badges">{p.badge && <span className={badgeClass(p.badge)}>{p.badge}</span>}{p.stock <= 0 && <span className="badge badge--out">Sold out</span>}</div>;

  if (!n) return (
    <div className="gal">
      <div className="gal__main gal__main--art" style={{ ["--tint" as string]: tint(p.color) }}>{badges}<Art name={p.art} color={p.color} />
        <span className="gal__ill">Illustration · photo coming soon</span></div>
    </div>
  );

  return (
    <div className="gal">
      <div className="gal__box">
        <button type="button" className="gal__main" aria-label={`Open photo viewer: ${p.name}`}
          onClick={() => { if (swipe.current?.moved) { swipe.current = null; return; } setViewer(true); }}
          onTouchStart={(e) => { swipe.current = { x: e.touches[0].clientX, moved: false }; }}
          onTouchEnd={(e) => { const s = swipe.current; if (!s || n < 2) return; const dx = e.changedTouches[0].clientX - s.x; if (Math.abs(dx) > 40) { s.moved = true; show(cur + (dx < 0 ? 1 : -1)); } }}>
          <img src={imgs[cur].large} alt={imgs[cur].alt || p.name} width={1200} height={1200} fetchPriority="high" />
          <span className="gal__zoom" aria-hidden="true"><Icon name="zoom" size={16} weight={2.4} />Click to zoom</span>
        </button>
        {badges}
        {n > 1 && <>
          <button type="button" className="gal__arr gal__arr--prev" onClick={() => show(cur - 1)} aria-label="Previous photo"><Icon name="chevL" size={20} weight={2.6} /></button>
          <button type="button" className="gal__arr gal__arr--next" onClick={() => show(cur + 1)} aria-label="Next photo"><Icon name="chevR" size={20} weight={2.6} /></button>
          <span className="gal__count" aria-live="polite">{cur + 1} / {n}</span>
        </>}
      </div>
      {n > 1 && (
        <div className="gal__thumbs" ref={thumbs}>
          {imgs.map((im, i) => (
            <button key={im.id} type="button" onClick={() => show(i)} aria-label={`Photo ${i + 1} of ${n}`} aria-current={i === cur}>
              <img src={im.small} alt="" loading="lazy" width={120} height={120} />
            </button>
          ))}
        </div>
      )}
      {imgs[cur].credit && <p className="gal__credit">Photo: {imgs[cur].credit}</p>}
      {viewer && <Viewer images={imgs.map((im, i) => ({ src: im.large, thumb: im.small, alt: im.alt || `${p.name} – photo ${i + 1}` }))} cur={cur} onChange={show} onClose={() => setViewer(false)} />}
    </div>
  );
}

function Viewer({ images, cur, onChange, onClose }: { images: { src: string; thumb: string; alt: string }[]; cur: number; onChange(i: number): void; onClose(): void }) {
  const box = useRef<HTMLDivElement>(null);
  const img = useRef<HTMLImageElement>(null);
  const [zoom, setZoom] = useState(false);
  const [origin, setOrigin] = useState("");
  const down = useRef<number | null>(null);
  const moved = useRef(false);
  const n = images.length;

  useEffect(() => { setZoom(false); setOrigin(""); }, [cur]);
  useEffect(() => {
    const opener = document.activeElement as HTMLElement | null;
    document.documentElement.classList.add("locked");
    box.current?.querySelector<HTMLElement>(".lb__x")?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      else if (e.key === "ArrowRight") onChange(cur + 1);
      else if (e.key === "ArrowLeft") onChange(cur - 1);
      else if (e.key === "Tab" && box.current) {
        const f = [...box.current.querySelectorAll<HTMLElement>("button")].filter((b) => b.offsetParent);
        const i = f.indexOf(document.activeElement as HTMLElement);
        if (e.shiftKey && i <= 0) { e.preventDefault(); f[f.length - 1].focus(); } else if (!e.shiftKey && i === f.length - 1) { e.preventDefault(); f[0].focus(); }
      }
    };
    document.addEventListener("keydown", onKey);
    return () => { document.removeEventListener("keydown", onKey); document.documentElement.classList.remove("locked"); opener?.focus(); };
  }, [cur, onChange, onClose]);

  const aim = (x: number, y: number) => { const r = img.current?.getBoundingClientRect(); if (r) setOrigin(`${((x - r.left) / r.width) * 100}% ${((y - r.top) / r.height) * 100}%`); };
  const it = images[cur];
  return (
    <div className="lb" ref={box} role="dialog" aria-modal="true" aria-label="Photo viewer">
      <div className="lb__top"><span aria-live="polite">{n > 1 ? `Photo ${cur + 1} of ${n}` : ""}</span>
        <button className="lb__x" type="button" onClick={onClose} aria-label="Close photo viewer"><Icon name="close" size={22} weight={2.6} /></button></div>
      <div className={"lb__stage" + (zoom ? " is-zoomed" : "")}
        onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
        onPointerDown={(e) => { down.current = e.clientX; moved.current = false; }}
        onPointerUp={(e) => { if (down.current === null) return; const dx = e.clientX - down.current; down.current = null; if (Math.abs(dx) > 50 && !zoom && n > 1) { moved.current = true; onChange(cur + (dx < 0 ? 1 : -1)); } }}
        onPointerMove={(e) => { if (zoom) aim(e.clientX, e.clientY); }}>
        <img ref={img} src={it.src} alt={it.alt} style={origin ? { transformOrigin: origin } : undefined}
          onClick={(e) => { if (moved.current) { moved.current = false; return; } if (!zoom) aim(e.clientX, e.clientY); else setOrigin(""); setZoom(!zoom); }} />
        {n > 1 && <>
          <button className="lb__nav lb__nav--prev" type="button" onClick={() => onChange(cur - 1)} aria-label="Previous photo"><Icon name="chevL" size={26} weight={2.6} /></button>
          <button className="lb__nav lb__nav--next" type="button" onClick={() => onChange(cur + 1)} aria-label="Next photo"><Icon name="chevR" size={26} weight={2.6} /></button>
        </>}
      </div>
      {n > 1 && (
        <div className="lb__thumbs">
          {images.map((x, i) => <button key={i} type="button" onClick={() => onChange(i)} aria-label={`Photo ${i + 1}`} aria-current={i === cur}><img src={x.thumb} alt="" loading="lazy" /></button>)}
        </div>
      )}
    </div>
  );
}
