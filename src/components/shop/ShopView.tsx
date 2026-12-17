"use client";
// Product list with filters: All toys, search results and category pages.
// Filters (a column on laptops, a "Filters" panel on phones and tablets): category, type (subcategory), brand, age
// group, price, availability and product type. Type and brand list only choices that have toys, with their numbers. Every change updates the page address; the server then draws the new first page of results
// (so the list is also complete without JavaScript and for search engines). "Show more toys" adds the next 24 here.
import { useEffect, useOptimistic, useRef, useState, useTransition, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import type { Category, Named, Product, ProductList } from "@/lib/types";
import { api, ShopError } from "@/lib/api";
import { rs } from "@/lib/format";
import { url } from "@/lib/addresses";
import { useStore } from "@/lib/store";
import { Icon } from "@/components/ui/Icon";
import { ProductCard } from "@/components/product/ProductCard";
import { AGE_LABEL, activeCount, apiQuery, EMPTY_FILTERS, sortsFor, toQuery, typesFor, type ShopState } from "./shop-state";

interface Props {
  state: ShopState; base: string; category?: Category | null; brand?: Named | null; categories: Category[]; hasSales: boolean;
  first: ProductList | null; error?: string;
}

export function ShopView({ state: fromServer, base, category, brand, categories, hasSales, first, error }: Props) {
  const router = useRouter();
  const { toast } = useStore();
  const [pending, start] = useTransition();
  // Filters show the customer's choice at once; the list follows when the server has drawn it
  const [state, setShown] = useOptimistic(fromServer);
  const key = base + toQuery(fromServer);
  const [more, setMore] = useState<{ key: string; items: Product[]; page: number }>({ key, items: [], page: 1 });
  const [loadingMore, setLoadingMore] = useState(false);
  const [open, setOpen] = useState(false);
  const [price, setPrice] = useState({ min: state.min ? String(state.min) : "", max: state.max ? String(state.max) : "" });
  const [priceErr, setPriceErr] = useState("");
  const panel = useRef<HTMLElement>(null);
  const opener = useRef<HTMLButtonElement>(null);

  // A new list from the server: forget the extra pages of the old one
  const extra = more.key === key ? more : { key, items: [], page: 1 };
  useEffect(() => { setPrice({ min: fromServer.min ? String(fromServer.min) : "", max: fromServer.max ? String(fromServer.max) : "" }); }, [fromServer.min, fromServer.max]);

  const go = (next: ShopState) => {
    const target = base + toQuery(next);
    start(() => { setShown(next); router.replace(target, { scroll: false }); });
  };
  const set = (patch: Partial<ShopState>) => go({ ...state, ...patch });
  const toggle = (list: string[], v: string) => (list.includes(v) ? list.filter((x) => x !== v) : [...list, v]);
  const clearAll = () => go({ ...state, ...EMPTY_FILTERS });

  const applyPrice = (e?: FormEvent) => {
    e?.preventDefault();
    const min = Math.max(0, parseInt(price.min, 10) || 0), max = Math.max(0, parseInt(price.max, 10) || 0);
    if (min && max && min > max) { setPriceErr("The minimum price must be lower than the maximum price."); return; }
    setPriceErr("");
    if (min !== state.min || max !== state.max) set({ min, max });
  };

  async function loadMore() {
    setLoadingMore(true);
    try {
      const d = await api<ProductList>("/products?" + apiQuery(fromServer, extra.page + 1, category?.slug, brand?.slug));
      setMore({ key, items: [...extra.items, ...d.items], page: extra.page + 1 });
    } catch (e) { toast(e instanceof ShopError ? e.message : "The toys could not be loaded."); }
    setLoadingMore(false);
  }

  // Filters panel on phones and tablets: Escape closes it, focus stays inside and returns to the Filters button
  useEffect(() => {
    if (!open) return;
    document.documentElement.classList.add("locked");
    panel.current?.querySelector<HTMLElement>(".filters__x")?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
      if (e.key !== "Tab" || !panel.current) return;
      const f = [...panel.current.querySelectorAll<HTMLElement>("a[href],button:not([disabled]),input,select")].filter((x) => x.offsetParent !== null);
      const a = f[0], z = f[f.length - 1];
      if (e.shiftKey && document.activeElement === a) { e.preventDefault(); z.focus(); } else if (!e.shiftKey && document.activeElement === z) { e.preventDefault(); a.focus(); }
    };
    document.addEventListener("keydown", onKey);
    const btn = opener.current;
    return () => { document.removeEventListener("keydown", onKey); document.documentElement.classList.remove("locked"); btn?.focus(); };
  }, [open]);

  const items = [...(first?.items || []), ...extra.items];
  const total = first?.total || 0;
  const hasMore = first ? extra.page * first.limit < total : false;
  const n = activeCount(state);
  const types = typesFor(hasSales);
  const totalText = `${total} ${total === 1 ? "toy" : "toys"}`;

  const facets = first?.facets || { brands: [], subcategories: [] };
  // keep chosen choices visible even when they now have no toys
  const subOpts = [...facets.subcategories, ...state.subs.filter((s) => !facets.subcategories.some((x) => x.slug === s)).map((s) => ({ slug: s, name: s.replace(/-/g, " "), count: 0 }))];
  const brandOpts = [...facets.brands, ...state.brands.filter((s) => !facets.brands.some((x) => x.slug === s)).map((s) => ({ slug: s, name: s.replace(/-/g, " "), count: 0 }))];
  const chips: [string, string, string][] = [];
  if (state.q) chips.push(["q", "", `"${state.q}"`]);
  state.cats.forEach((s) => chips.push(["cat", s, categories.find((c) => c.slug === s)?.name || s]));
  state.subs.forEach((s) => chips.push(["sub", s, subOpts.find((x) => x.slug === s)?.name || s]));
  state.brands.forEach((s) => chips.push(["brand", s, brandOpts.find((x) => x.slug === s)?.name || s]));
  state.ages.forEach((a) => chips.push(["age", a, AGE_LABEL[a] || a]));
  if (state.min) chips.push(["min", "", "From " + rs(state.min)]);
  if (state.max) chips.push(["max", "", "Up to " + rs(state.max)]);
  if (state.stock) chips.push(["stock", "", state.stock === "in" ? "In stock" : "Out of stock"]);
  state.types.forEach((t) => chips.push(["type", t, types.find(([v]) => v === t)?.[1] || t]));
  const removeChip = (k: string, v: string) => {
    if (k === "q") return go({ ...state, q: "" });
    if (k === "cat") return set({ cats: state.cats.filter((x) => x !== v) });
    if (k === "sub") return set({ subs: state.subs.filter((x) => x !== v) });
    if (k === "brand") return set({ brands: state.brands.filter((x) => x !== v) });
    if (k === "age") return set({ ages: state.ages.filter((x) => x !== v) });
    if (k === "type") return set({ types: state.types.filter((x) => x !== v) });
    if (k === "min") return set({ min: 0 });
    if (k === "max") return set({ max: 0 });
    if (k === "stock") return set({ stock: "" });
  };

  return (
    <div className="shopl">
      <div className={"scrim scrim--filters" + (open ? " on" : "")} onClick={() => setOpen(false)} aria-hidden="true" />
      <aside ref={panel} id="filters" className={"filters" + (open ? " on" : "")} aria-label="Filters">
        <div className="filters__hd"><h2>Filters</h2><button className="filters__x iconbtn" type="button" onClick={() => setOpen(false)} aria-label="Close filters"><Icon name="close" size={20} weight={2.6} /></button></div>
        <form className="filters__body" onSubmit={applyPrice} noValidate>
          <fieldset className="fgp">
            <legend>{category ? "Categories" : "Category"}</legend>
            {category ? (
              <ul className="fcats">
                <li><a href="/shop">All toys</a></li>
                {categories.map((c) => <li key={c.slug}><a href={url.category(c.slug)} aria-current={c.slug === category.slug ? "page" : undefined}>{c.name}<span>{c.count}</span></a></li>)}
              </ul>
            ) : categories.map((c) => (
              <label className="fck" key={c.slug}><input type="checkbox" checked={state.cats.includes(c.slug)} onChange={() => set({ cats: toggle(state.cats, c.slug) })} /><span>{c.name}</span><small>{c.count}</small></label>
            ))}
          </fieldset>
          {subOpts.length > 0 && (
            <fieldset className="fgp">
              <legend>Type</legend>
              <div className="fgp__scroll">
                {subOpts.map((x) => (
                  <label className="fck" key={x.slug}><input type="checkbox" checked={state.subs.includes(x.slug)} onChange={() => set({ subs: toggle(state.subs, x.slug) })} /><span>{x.name}</span><small>{x.count}</small></label>
                ))}
              </div>
            </fieldset>
          )}
          {!brand && brandOpts.length > 0 && (
            <fieldset className="fgp">
              <legend>Brand</legend>
              <div className="fgp__scroll">
                {brandOpts.map((x) => (
                  <label className="fck" key={x.slug}><input type="checkbox" checked={state.brands.includes(x.slug)} onChange={() => set({ brands: toggle(state.brands, x.slug) })} /><span>{x.name}</span><small>{x.count}</small></label>
                ))}
              </div>
            </fieldset>
          )}
          <fieldset className="fgp">
            <legend>Age group</legend>
            {Object.entries(AGE_LABEL).map(([id, label]) => (
              <label className="fck" key={id}><input type="checkbox" checked={state.ages.includes(id)} onChange={() => set({ ages: toggle(state.ages, id) })} /><span>{label}</span></label>
            ))}
          </fieldset>
          <fieldset className="fgp">
            <legend>Price (Rs)</legend>
            <div className="fprice">
              <label><span className="sr">Minimum price</span><input type="number" min={0} step={50} inputMode="numeric" placeholder="Min" value={price.min} onChange={(e) => setPrice({ ...price, min: e.target.value })} onBlur={() => applyPrice()} /></label>
              <span aria-hidden="true">–</span>
              <label><span className="sr">Maximum price</span><input type="number" min={0} step={50} inputMode="numeric" placeholder="Max" value={price.max} onChange={(e) => setPrice({ ...price, max: e.target.value })} onBlur={() => applyPrice()} /></label>
              <button className="btn btn--ghost btn--sm" type="submit">Go</button>
            </div>
            {priceErr && <p className="ferr" role="alert">{priceErr}</p>}
          </fieldset>
          <fieldset className="fgp">
            <legend>Availability</legend>
            {([["", "All"], ["in", "In stock"], ["out", "Out of stock"]] as const).map(([v, l]) => (
              <label className="fck" key={v || "all"}><input type="radio" name="stock" checked={state.stock === v} onChange={() => set({ stock: v })} /><span>{l}</span></label>
            ))}
          </fieldset>
          <fieldset className="fgp">
            <legend>Product type</legend>
            {types.map(([v, l]) => (
              <label className="fck" key={v}><input type="checkbox" checked={state.types.includes(v)} onChange={() => set({ types: toggle(state.types, v) })} /><span>{l}</span></label>
            ))}
          </fieldset>
        </form>
        <div className="filters__ft">
          <button className="btn btn--ghost" type="button" onClick={clearAll} disabled={!n && !state.q}>Clear filters</button>
          <button className="btn btn--pink" type="button" onClick={() => setOpen(false)}>{total ? `Show ${totalText}` : "Show toys"}</button>
        </div>
      </aside>

      <div className="results">
        <div className="rbar">
          <button ref={opener} className="btn btn--ghost fopen" type="button" onClick={() => setOpen(true)} aria-controls="filters" aria-expanded={open}>
            <Icon name="filter" size={18} weight={2.6} />Filters{n > 0 && <span className="fopen__n">{n}</span>}
          </button>
          <span className="rbar__n" role="status" aria-live="polite">{first ? totalText : ""}</span>
          <label className="sortl"><span>Sort by</span>
            <select value={state.sort} onChange={(e) => set({ sort: e.target.value })}>
              {sortsFor(hasSales).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
            </select>
          </label>
        </div>
        {chips.length > 0 && (
          <div className="achips">
            {chips.map(([k, v, l]) => (
              <button key={k + v} className="chip achip" type="button" onClick={() => removeChip(k, v)} aria-label={`Remove filter: ${l}`}>{l}<span className="x" aria-hidden="true">×</span></button>
            ))}
            {chips.length > 1 && <button className="linkbtn" type="button" onClick={clearAll}>Clear all</button>}
          </div>
        )}
        <div className={"results__list" + (pending ? " is-loading" : "")} aria-busy={pending}>
          {error ? (
            <div className="empty" role="alert">
              <p>The toys could not be loaded. {error}</p>
              <div className="actions"><button className="btn btn--pink" type="button" onClick={() => router.refresh()}>Try again</button></div>
            </div>
          ) : items.length ? (
            <div className="grid grid--shop">{items.map((p, i) => <ProductCard key={p.id} p={p} eager={i < 4} />)}</div>
          ) : (
            <div className="empty">
              <img className="mascot" src="/assets/images/mark.svg" alt="" width={120} height={120} />
              <h2>No toys found</h2>
              <p>Try another search or remove some filters.</p>
              <div className="actions">{n || state.q ? <button className="btn btn--pink" type="button" onClick={clearAll}>Clear filters</button> : <a className="btn btn--pink" href="/shop">Show all toys</a>}</div>
            </div>
          )}
        </div>
        {hasMore && (
          <div className="more">
            <p className="more__n">Showing {items.length} of {total}</p>
            <button className="btn btn--ghost btn--lg" type="button" onClick={loadMore} disabled={loadingMore}>{loadingMore ? "Loading…" : "Show more toys"}</button>
          </div>
        )}
      </div>
    </div>
  );
}
