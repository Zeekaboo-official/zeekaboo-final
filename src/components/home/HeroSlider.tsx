"use client";
// The banner slider: arrows, dots, swipe, keyboard (← →), plays on every 6 seconds. It rests while a mouse is over it,
// while keyboard focus is inside or the tab is hidden; for visitors who asked for less motion it does not play by itself.
import { Children, useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { Icon } from "@/components/ui/Icon";

const AUTOPLAY_MS = 6000;

export function HeroSlider({ children }: { children: ReactNode }) {
  const slides = Children.toArray(children);
  const n = slides.length;
  const [i, setI] = useState(0);
  const hover = useRef(false);
  const focusIn = useRef(false);
  const touch = useRef<{ x: number; y: number } | null>(null);
  const [still, setStill] = useState(false);

  const go = useCallback((k: number) => setI(((k % n) + n) % n), [n]);
  useEffect(() => { setStill(window.matchMedia("(prefers-reduced-motion: reduce)").matches); }, []);
  useEffect(() => {
    if (n < 2 || still) return;
    const t = setInterval(() => { if (!hover.current && !focusIn.current && !document.hidden) setI((x) => (x + 1) % n); }, AUTOPLAY_MS);
    return () => clearInterval(t);
  }, [n, still]);

  if (!n) return null;
  return (
    <section className="hero" aria-roledescription="carousel" aria-label="Highlights"
      onMouseEnter={() => { hover.current = true; }} onMouseLeave={() => { hover.current = false; }}
      onFocus={(e) => { focusIn.current = (e.target as Element).matches(":focus-visible"); }} onBlur={() => { focusIn.current = false; }}
      onKeyDown={(e) => { if (e.key === "ArrowLeft") go(i - 1); if (e.key === "ArrowRight") go(i + 1); }}
      onTouchStart={(e) => { touch.current = { x: e.touches[0].clientX, y: e.touches[0].clientY }; }}
      onTouchEnd={(e) => {
        const s = touch.current; touch.current = null; if (!s) return;
        const dx = e.changedTouches[0].clientX - s.x; const dy = e.changedTouches[0].clientY - s.y;
        if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy)) go(i + (dx < 0 ? 1 : -1));
      }}>
      <div className="hero__track" style={{ transform: `translateX(${-i * 100}%)` }}>
        {slides.map((s, k) => (
          <div key={k} className="hero__slide" role="group" aria-roledescription="slide" aria-label={`${k + 1} of ${n}`} aria-hidden={k !== i} inert={k !== i}>{s}</div>
        ))}
      </div>
      {n > 1 && (
        <div className="hero__ctrl">
          <button className="hero__arrow" type="button" onClick={() => go(i - 1)} aria-label="Previous slide"><Icon name="chevL" size={22} weight={3} /></button>
          <div className="hero__dots">
            {slides.map((_, k) => <button key={k} type="button" className={k === i ? "on" : ""} aria-label={`Show slide ${k + 1}`} aria-current={k === i ? "true" : undefined} onClick={() => go(k)} />)}
          </div>
          <button className="hero__arrow" type="button" onClick={() => go(i + 1)} aria-label="Next slide"><Icon name="chevR" size={22} weight={3} /></button>
        </div>
      )}
    </section>
  );
}
