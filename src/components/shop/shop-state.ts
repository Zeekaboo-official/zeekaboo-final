// The product-list filters, read from and written to the page address, so a filtered list can be shared or bookmarked:
//   /shop?q=car&cat=puzzles,dolls&sub=board-games&brand=acme&age=0-2,3-5&min=500&max=3000&stock=in&type=sale,new&sort=low
// The same rules as the store before the redesign (old links such as /shop?sale=1 still work).
// Used on the server (first page of results, title) and in the browser (filter panel).
import type { Category } from "@/lib/types";

export const SORTS: [string, string][] = [["featured", "Featured"], ["new", "Newest first"], ["low", "Price: low to high"], ["high", "Price: high to low"], ["name", "Name: A to Z"], ["best", "Best selling"]];
export const TYPES: [string, string][] = [["new", "New arrivals"], ["featured", "Top picks"], ["sale", "On sale"], ["best", "Best sellers"]];
export const AGE_LABEL: Record<string, string> = { "0-2": "Baby (0–2 yrs)", "3-5": "Toddler (3–5 yrs)", "6-8": "Kids (6–8 yrs)", "9+": "Big kids (9+ yrs)" };
export const PAGE_SIZE = 24;

export interface ShopState { q: string; cats: string[]; subs: string[]; brands: string[]; ages: string[]; min: number; max: number; stock: "" | "in" | "out"; types: string[]; sort: string }
export type Params = Record<string, string | string[] | undefined>;

const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) || "";
const listOf = (v: string | string[] | undefined) => one(v).split(",").map((x) => x.trim()).filter(Boolean);
const num = (v: string | string[] | undefined) => Math.max(0, parseInt(one(v), 10) || 0);

export const sortsFor = (hasSales: boolean) => SORTS.filter(([v]) => v !== "best" || hasSales);
export const typesFor = (hasSales: boolean) => TYPES.filter(([v]) => v !== "best" || hasSales);

const SLUG = /^[a-z0-9][a-z0-9-]{0,99}$/;
export function readState(sp: Params, cats: Category[], hasSales: boolean, inCategory: boolean, inBrand = false): ShopState {
  const types = new Set(listOf(sp.type));
  if (one(sp.sale) === "1") types.add("sale"); // older links: /shop?sale=1
  const stock = one(sp.stock);
  const sort = one(sp.sort);
  return {
    q: one(sp.q).slice(0, 80),
    cats: inCategory ? [] : listOf(sp.cat).filter((s) => cats.some((c) => c.slug === s)),
    subs: listOf(sp.sub).filter((s) => SLUG.test(s)).slice(0, 20),
    brands: inBrand ? [] : listOf(sp.brand).filter((s) => SLUG.test(s)).slice(0, 20),
    ages: listOf(sp.age).filter((a) => a in AGE_LABEL),
    min: num(sp.min),
    max: num(sp.max),
    stock: stock === "in" || stock === "out" ? stock : "",
    types: [...types].filter((t) => typesFor(hasSales).some(([v]) => v === t)),
    sort: sortsFor(hasSales).some(([v]) => v === sort) ? sort : "featured",
  };
}

// The address of the list (without the path)
export function toQuery(st: ShopState) {
  const p = new URLSearchParams();
  if (st.q) p.set("q", st.q);
  if (st.cats.length) p.set("cat", st.cats.join(","));
  if (st.subs.length) p.set("sub", st.subs.join(","));
  if (st.brands.length) p.set("brand", st.brands.join(","));
  if (st.ages.length) p.set("age", st.ages.join(","));
  if (st.min) p.set("min", String(st.min));
  if (st.max) p.set("max", String(st.max));
  if (st.stock) p.set("stock", st.stock);
  if (st.types.length) p.set("type", st.types.join(","));
  if (st.sort !== "featured") p.set("sort", st.sort);
  const s = p.toString();
  return s ? "?" + s : "";
}

// The query for GET /api/products (backend/services/catalog.js → listProducts)
// facets = true also asks for the brand and type choices with their numbers (first page only)
export function apiQuery(st: ShopState, page: number, catSlug?: string, brandSlug?: string, facets = false) {
  const p = new URLSearchParams({ limit: String(PAGE_SIZE), page: String(page), sort: st.sort });
  if (catSlug) p.set("cat", catSlug); else if (st.cats.length) p.set("cat", st.cats.join(","));
  if (brandSlug) p.set("brand", brandSlug); else if (st.brands.length) p.set("brand", st.brands.join(","));
  if (st.subs.length) p.set("sub", st.subs.join(","));
  if (facets) p.set("facets", "1");
  if (st.q) p.set("q", st.q);
  if (st.ages.length) p.set("age", st.ages.join(","));
  if (st.min) p.set("min", String(st.min));
  if (st.max) p.set("max", String(st.max));
  if (st.stock) p.set("stock", st.stock);
  if (st.types.length) p.set("type", st.types.join(","));
  return p.toString();
}

export function titleOf(st: ShopState) {
  if (st.q) return `Results for "${st.q}"`;
  if (st.types.length === 1 && !st.cats.length && !st.ages.length) return ({ new: "New arrivals", featured: "Top picks", sale: "Toys on sale", best: "Best sellers" } as Record<string, string>)[st.types[0]];
  if (st.ages.length === 1 && !st.cats.length && !st.types.length) return `Toys for ${st.ages[0] === "9+" ? "9+ years" : st.ages[0] + " years"}`;
  return "All toys";
}

export const activeCount = (st: ShopState) => st.cats.length + st.subs.length + st.brands.length + st.ages.length + (st.min ? 1 : 0) + (st.max ? 1 : 0) + (st.stock ? 1 : 0) + st.types.length;
export const EMPTY_FILTERS: Omit<ShopState, "sort"> = { q: "", cats: [], subs: [], brands: [], ages: [], min: 0, max: 0, stock: "", types: [] };
