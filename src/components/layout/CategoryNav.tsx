"use client";
// Category bar under the header: "All toys" + every category from the admin panel. Arrows always work and go round;
// the bar moves on by one category every few seconds (stops while the mouse or keyboard is on it, for a while after
// the visitor uses it, and for visitors who asked for less motion).
// On computers with a mouse, resting on a category opens its menu (types, age groups, "Shop all"); resting on
// "All toys" opens every category with its types. The same links are in the Menu panel for touch and keyboard users.
import { useCallback, useEffect, useRef, useState } from "react";
import { AGE_LONG } from "@/lib/format";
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
  const [mega, setMega] = useState<string | null>(null);
  const megaTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const canHover = useRef(false);
  useEffect(() => { canHover.current = window.matchMedia("(hover: hover) and (pointer: fine) and (min-width: 1024px)").matches; }, []);
  const openMega = (slug: string) => { if (!canHover.current) return; clearTimeout(megaTimer.current); megaTimer.current = setTimeout(() => setMega(slug), mega === null ? 180 : 60); };
  const closeMega = () => { clearTimeout(megaTimer.current); megaTimer.current = setTimeout(() => setMega(null), 220); };
  useEffect(() => { setMega(null); }, [path]);
  useEffect(() => {
    if (mega === null) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setMega(null); };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [mega]);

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
    <div className="catbar" onMouseEnter={() => { hover.current = true; }} onMouseLeave={() => { hover.current = false; closeMega(); }}>
      <div className="wrap catbar__in">
        <button className="catbar__arrow" type="button" aria-label="Scroll categories left" onClick={() => { pause(); step(-1); }}><Icon name="chevL" size={18} weight={3} /></button>
        <nav className="catbar__list" ref={nav} aria-label="Categories" onPointerDown={pause} onWheel={pause} onKeyDown={pause}>
          {items.map((c) => {
            const on = current !== null && current === c.slug;
            return (
              <a key={c.slug || "all"} href={c.slug ? url.category(c.slug) : "/shop"} aria-current={on ? "page" : undefined}
                onMouseEnter={() => openMega(c.slug)} className={mega === c.slug ? "is-mega" : undefined}
                style={{ ["--tint" as string]: tint(c.color), ["--solid" as string]: SOLID[c.color] || SOLID.pink, ["--on" as string]: onC(c.color === "gold" ? "gold" : "pink") }}>
                <span className="catbar__ic"><Art name={c.art} color={c.color === "ink" ? "pink" : c.color} className="art" /></span>{c.name}
              </a>
            );
          })}
        </nav>
        <button className="catbar__arrow" type="button" aria-label="Scroll categories right" onClick={() => { pause(); step(1); }}><Icon name="chevR" size={18} weight={3} /></button>
      </div>
      {mega !== null && <MegaPanel slug={mega} onEnter={() => clearTimeout(megaTimer.current)} onLeave={closeMega} />}
    </div>
  );
}

// The menu panel under the category bar (computers with a mouse)
function MegaPanel({ slug, onEnter, onLeave }: { slug: string; onEnter(): void; onLeave(): void }) {
  const { boot } = useStore();
  const cats = boot.categories;
  if (!slug) {
    return (
      <div className="mega" onMouseEnter={onEnter} onMouseLeave={onLeave}>
        <div className="wrap mega__all">
          {cats.map((c) => (
            <div key={c.slug} className="mega__col">
              <a className="mega__cat" href={url.category(c.slug)}><span className="mega__ic" style={{ ["--tint" as string]: tint(c.color) }}><Art name={c.art} color={c.color} /></span>{c.name}</a>
              {(c.subs || []).slice(0, 5).map((x) => <a key={x.slug} className="mega__link" href={`${url.category(c.slug)}?sub=${encodeURIComponent(x.slug)}`}>{x.name}</a>)}
            </div>
          ))}
        </div>
      </div>
    );
  }
  const c = cats.find((x) => x.slug === slug);
  if (!c) return null;
  return (
    <div className="mega" onMouseEnter={onEnter} onMouseLeave={onLeave}>
      <div className="wrap mega__one">
        <div className="mega__intro" style={{ ["--tint" as string]: tint(c.color) }}>
          <span className="mega__art"><Art name={c.art} color={c.color} /></span>
          <div><b>{c.name}</b><p>{c.description}</p><a className="btn btn--ink btn--sm" href={url.category(c.slug)}>Shop all {c.count} toys</a></div>
        </div>
        {c.subs && c.subs.length > 0 && (
          <div className="mega__group"><h3>Types</h3>
            <ul>{c.subs.map((x) => <li key={x.slug}><a href={`${url.category(c.slug)}?sub=${encodeURIComponent(x.slug)}`}>{x.name}<small>{x.count}</small></a></li>)}</ul>
          </div>
        )}
        {c.ages.length > 0 && (
          <div className="mega__group"><h3>By age</h3>
            <ul>{c.ages.map((a) => <li key={a}><a href={`${url.category(c.slug)}?age=${encodeURIComponent(a)}`}>{AGE_LONG[a] || a}</a></li>)}</ul>
          </div>
        )}
      </div>
    </div>
  );
}
