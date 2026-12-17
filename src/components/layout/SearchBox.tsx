"use client";
// Header search with suggestions while typing (GET /api/search/suggest): up to 6 toys with photo and price, matching
// categories and brands, and "See all results". Keyboard: ↓ ↑ to move, Enter to open, Esc to close. Without
// JavaScript (or when nothing is chosen) the form simply opens /shop?q=….
import { useEffect, useId, useRef, useState } from "react";
import { api } from "@/lib/api";
import { rs } from "@/lib/format";
import { url } from "@/lib/addresses";
import { tint } from "@/lib/art";
import type { Suggestions } from "@/lib/types";
import { SITE } from "@/lib/site";
import { Art } from "@/components/ui/Art";
import { Icon } from "@/components/ui/Icon";

type Opt = { href: string; key: string; node: React.ReactNode };

export function SearchBox({ q, setQ }: { q: string; setQ(v: string): void }) {
  const id = useId();
  const [data, setData] = useState<Suggestions | null>(null);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const [loading, setLoading] = useState(false);
  const cache = useRef(new Map<string, Suggestions>());
  const box = useRef<HTMLFormElement>(null);
  const term = q.trim();

  useEffect(() => {
    if (term.length < 2) { setData(null); setLoading(false); return; }
    const hit = cache.current.get(term.toLowerCase());
    if (hit) { setData(hit); return; }
    let stale = false;
    setLoading(true);
    const t = setTimeout(() => {
      api<Suggestions>("/search/suggest?q=" + encodeURIComponent(term))
        .then((r) => { cache.current.set(term.toLowerCase(), r); if (!stale) { setData(r); setActive(-1); } })
        .catch(() => { if (!stale) setData(null); })
        .finally(() => { if (!stale) setLoading(false); });
    }, 180);
    return () => { stale = true; clearTimeout(t); };
  }, [term]);

  // close when clicking elsewhere
  useEffect(() => {
    const onDown = (e: PointerEvent) => { if (box.current && !box.current.contains(e.target as Node)) setOpen(false); };
    document.addEventListener("pointerdown", onDown);
    return () => document.removeEventListener("pointerdown", onDown);
  }, []);

  const opts: Opt[] = [];
  if (data && term.length >= 2) {
    data.products.forEach((p) => opts.push({
      key: "p" + p.slug, href: url.product(p.slug),
      node: <>
        <span className="sug__pic" style={{ ["--tint" as string]: p.image ? "#fff" : tint(p.color) }}>{p.image ? <img src={p.image} alt="" width={48} height={48} loading="lazy" /> : <Art name={p.art} color={p.color} />}</span>
        <span className="sug__txt"><b>{p.name}</b>{p.category && <small>{p.category}</small>}</span>
        <span className="sug__price">{rs(p.price)}</span>
      </>,
    }));
    data.categories.forEach((c) => opts.push({ key: "c" + c.slug, href: url.category(c.slug), node: <><span className="sug__tag">Category</span><b>{c.name}</b></> }));
    data.brands.forEach((b) => opts.push({ key: "b" + b.slug, href: url.brand(b.slug), node: <><span className="sug__tag">Brand</span><b>{b.name}</b></> }));
    if (data.total > 0) opts.push({ key: "all", href: "/shop?q=" + encodeURIComponent(term), node: <span className="sug__all">See all {data.total} result{data.total === 1 ? "" : "s"} for “{term}” <Icon name="arrowR" size={16} weight={2.6} /></span> });
  }
  const show = open && term.length >= 2 && (opts.length > 0 || (!loading && data !== null));

  const onKey = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "ArrowDown") { e.preventDefault(); setOpen(true); setActive((a) => Math.min(opts.length - 1, a + 1)); }
    else if (e.key === "ArrowUp") { e.preventDefault(); setActive((a) => Math.max(-1, a - 1)); }
    else if (e.key === "Escape") { if (open) { e.preventDefault(); setOpen(false); setActive(-1); } }
    else if (e.key === "Enter" && show && active >= 0 && opts[active]) { e.preventDefault(); window.location.assign(opts[active].href); }
  };

  return (
    <form className="hdr__search" role="search" action="/shop" method="get" ref={box} onSubmit={() => setOpen(false)}>
      <label className="sr" htmlFor="q">Search toys</label>
      <Icon name="search" size={19} weight={2.6} className="hdr__search-ic" />
      <input id="q" name="q" type="search" value={q} placeholder={SITE.searchPlaceholder} autoComplete="off" enterKeyHint="search"
        role="combobox" aria-autocomplete="list" aria-expanded={show} aria-controls={id + "-list"}
        aria-activedescendant={show && active >= 0 ? `${id}-o${active}` : undefined}
        onChange={(e) => { setQ(e.target.value); setOpen(true); setActive(-1); }} onFocus={() => setOpen(true)} onKeyDown={onKey} />
      <button type="submit" className="hdr__search-go">Search</button>
      <div className={"sug" + (show ? " on" : "")} hidden={!show}>
        <ul id={id + "-list"} role="listbox" aria-label="Search suggestions">
          {opts.map((o, i) => (
            <li key={o.key} id={`${id}-o${i}`} role="option" aria-selected={i === active} className={o.key === "all" ? "sug__last" : ""}>
              <a href={o.href} tabIndex={-1} onMouseEnter={() => setActive(i)}>{o.node}</a>
            </li>
          ))}
        </ul>
        {opts.length === 0 && <p className="sug__none">No toys found for “{term}”. Try another word, like “car” or “puzzle”.</p>}
        <span className="sr" aria-live="polite">{show ? (data && data.total ? `${data.total} toys found` : "No toys found") : ""}</span>
      </div>
    </form>
  );
}
