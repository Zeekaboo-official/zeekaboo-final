"use client";
// Category bar under the header: "All toys" + every category from the admin panel. Arrows always work and go round;
// the bar moves on by one category every few seconds (stops while the mouse or keyboard is on it, for a while after
// the visitor uses it, and for visitors who asked for less motion).
import { useCallback, useEffect, useRef } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import { useStore } from "@/lib/store";
import { SITE } from "@/lib/site";
import { url } from "@/lib/addresses";
import { Art } from "@/components/ui/Art";
import { Icon } from "@/components/ui/Icon";
import { tint, onC } from "@/lib/art";

const SOLID: Record<string, string> = { pink: "#D62D60", teal: "#0E7F79", lav: "#7254C4", gold: "#FFB81C", sky: "#5AB4F0", mint: "#7CCB8F", ink: "#2A1650" };
const EVERY = 2800;
const RESUME_AFTER = 6000;

export function CategoryNav() {
  const { boot } = useStore();
  const path = usePathname();
  const params = useSearchParams();
  const nav = useRef<HTMLDivElement>(null);
  const pausedUntil = useRef(0);
  const hover = useRef(false);

  const current = path.startsWith("/category/") ? decodeURIComponent(path.split("/")[2] || "") : path === "/shop" && !params.toString() ? "" : null;
  const items = [{ slug: "", name: SITE.allToysLink.name, art: SITE.allToysLink.art, color: "pink" }, ...boot.categories.map((c) => ({ slug: c.slug, name: c.name, art: c.art, color: c.color }))];

  const step = useCallback((dir: 1 | -1) => {
    const el = nav.current; if (!el) return;
    const max = el.scrollWidth - el.clientWidth;
    if (max <= 2) return;
    const links = [...el.querySelectorAll("a")];
    const x = el.scrollLeft;
    let target: number;
    if (dir > 0) {
      if (x >= max - 4) target = 0;
      else { const nxt = links.find((a) => a.offsetLeft > x + 4); target = nxt ? Math.min(nxt.offsetLeft - 8, max) : 0; }
    } else {
      if (x <= 4) target = max;
      else { const prv = [...links].reverse().find((a) => a.offsetLeft < x - 4); target = prv ? Math.max(prv.offsetLeft - 8, 0) : 0; }
    }
    el.scrollTo({ left: target, behavior: "smooth" });
  }, []);

  const pause = () => { pausedUntil.current = Date.now() + RESUME_AFTER; };

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const t = setInterval(() => {
      if (hover.current || Date.now() < pausedUntil.current || document.hidden) return;
      if (nav.current && nav.current.contains(document.activeElement)) return;
      step(1);
    }, EVERY);
    return () => clearInterval(t);
  }, [step]);

  // bring the current category into view
  useEffect(() => {
    const el = nav.current; if (!el) return;
    const a = el.querySelector<HTMLElement>('[aria-current="page"]');
    if (a) { el.scrollTo({ left: Math.max(0, a.offsetLeft - 40) }); pause(); }
  }, [current]);

  return (
    <div className="catbar" onMouseEnter={() => { hover.current = true; }} onMouseLeave={() => { hover.current = false; }}>
      <div className="wrap catbar__in">
        <button className="catbar__arrow" type="button" aria-label="Scroll categories left" onClick={() => { pause(); step(-1); }}><Icon name="chevL" size={18} weight={3} /></button>
        <nav className="catbar__list" ref={nav} aria-label="Categories" onPointerDown={pause} onWheel={pause} onKeyDown={pause}>
          {items.map((c) => {
            const on = current !== null && current === c.slug;
            return (
              <a key={c.slug || "all"} href={c.slug ? url.category(c.slug) : "/shop"} aria-current={on ? "page" : undefined}
                style={{ ["--tint" as string]: tint(c.color), ["--solid" as string]: SOLID[c.color] || SOLID.pink, ["--on" as string]: onC(c.color === "gold" ? "gold" : "pink") }}>
                <span className="catbar__ic"><Art name={c.art} color={c.color === "ink" ? "pink" : c.color} className="art" /></span>{c.name}
              </a>
            );
          })}
        </nav>
        <button className="catbar__arrow" type="button" aria-label="Scroll categories right" onClick={() => { pause(); step(1); }}><Icon name="chevR" size={18} weight={3} /></button>
      </div>
    </div>
  );
}
