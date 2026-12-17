"use client";
// A row of cards that scrolls sideways: arrows go round (→ on the last card goes back to the first), and it can move
// on by itself every few seconds. It stops while the mouse or keyboard is on it, for a while after the visitor uses
// it, while `paused` is true (e.g. a video is playing) and for visitors who asked their device for less motion.
import { useCallback, useEffect, useRef } from "react";
import { Icon } from "./Icon";

export function useRail(every: number, paused = false) {
  const track = useRef<HTMLDivElement>(null);
  const holdUntil = useRef(0);
  const hovering = useRef(false);
  const inside = useRef(false);
  const pausedRef = useRef(paused);
  pausedRef.current = paused;

  const hold = useCallback((ms = 8000) => { holdUntil.current = Date.now() + ms; }, []);
  const go = useCallback((dir: 1 | -1) => {
    const t = track.current; if (!t) return;
    const card = t.firstElementChild as HTMLElement | null;
    const step = card ? card.getBoundingClientRect().width + parseFloat(getComputedStyle(t).columnGap || "18") : t.clientWidth;
    const atEnd = t.scrollLeft + t.clientWidth >= t.scrollWidth - 4;
    if (dir > 0 && atEnd) t.scrollTo({ left: 0, behavior: "smooth" });
    else if (dir < 0 && t.scrollLeft < 4) t.scrollTo({ left: t.scrollWidth, behavior: "smooth" });
    else t.scrollBy({ left: dir * step, behavior: "smooth" });
  }, []);

  useEffect(() => {
    if (!every || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const id = setInterval(() => {
      const t = track.current; if (!t) return;
      if (hovering.current || inside.current || pausedRef.current || document.hidden || Date.now() < holdUntil.current || t.scrollWidth <= t.clientWidth + 4) return;
      go(1);
    }, every);
    return () => clearInterval(id);
  }, [every, go]);

  const sectionProps = {
    onPointerEnter: (e: React.PointerEvent) => { if (e.pointerType === "mouse") hovering.current = true; },
    onPointerLeave: () => { hovering.current = false; },
    onFocus: (e: React.FocusEvent) => { inside.current = (e.target as Element).matches(":focus-visible"); },
    onBlur: () => { inside.current = false; },
  };
  const trackProps = { ref: track, onPointerDown: () => hold(), onWheel: () => hold(), onTouchStart: () => hold() };
  return { go, hold, sectionProps, trackProps };
}

export function RailArrows({ onPrev, onNext, label }: { onPrev(): void; onNext(): void; label: string }) {
  return (
    <div className="rail-nav">
      <button className="rail-btn" type="button" onClick={onPrev} aria-label={`Previous ${label}`}><Icon name="chevL" size={20} weight={2.6} /></button>
      <button className="rail-btn" type="button" onClick={onNext} aria-label={`More ${label}`}><Icon name="chevR" size={20} weight={2.6} /></button>
    </div>
  );
}
