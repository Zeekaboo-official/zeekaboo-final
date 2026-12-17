// Server-side access to the shop's Express API (used by pages while they are drawn on the server).
// On Cloudflare the Worker (worker/index.js) registers an in-process bridge, globalThis.__zkBackend: the call runs the
// Express app directly inside the same request, with the same database connections – no extra network hop.
// In `next dev` (npm run dev:web) it falls back to HTTP against ZK_API_ORIGIN (the Express server, npm run dev:node).
import "server-only";
import { cache } from "react";
import { headers } from "next/headers";
import type { Boot, Brand, HomeData, PageContent, ProductDetail, ProductList, SeoMeta } from "./types";

type Bridge = (path: string, init?: RequestInit) => Promise<Response>;

export class ApiError extends Error {
  constructor(public status: number, message: string) { super(message); }
}

async function call(path: string): Promise<Response> {
  const bridge = (globalThis as { __zkBackend?: Bridge }).__zkBackend;
  const h = await headers();
  const init: RequestInit = { headers: { Accept: "application/json", "X-Forwarded-For": h.get("x-forwarded-for") || "" } };
  if (bridge) return bridge(path, init);
  return fetch((process.env.ZK_API_ORIGIN || "http://127.0.0.1:3000") + path, { ...init, cache: "no-store" });
}

export async function apiGet<T>(path: string): Promise<T> {
  const res = await call(path);
  if (!res.ok) {
    let msg = `API ${path} answered ${res.status}`;
    try { const j = (await res.json()) as { error?: string }; if (j.error) msg = j.error; } catch { /* not JSON */ }
    throw new ApiError(res.status, msg);
  }
  return (await res.json()) as T;
}

// null when the API says 404
export async function apiGetOr404<T>(path: string): Promise<T | null> {
  try { return await apiGet<T>(path); } catch (e) { if (e instanceof ApiError && e.status === 404) return null; throw e; }
}

// Each is read once per page request, however many components ask for it
export const getBoot = cache(() => apiGet<Boot>("/api/boot"));
export const getHome = cache(() => apiGet<HomeData>("/api/home"));
export const getProduct = cache((slug: string) => apiGetOr404<ProductDetail>("/api/products/" + encodeURIComponent(slug)));
export const getBrand = cache((slug: string) => apiGetOr404<Omit<Brand, "featured">>("/api/brands/" + encodeURIComponent(slug)));
export const getPage = cache((slug: string) => apiGetOr404<PageContent>("/api/pages/" + encodeURIComponent(slug)));
export const getProducts = (query: string) => apiGet<ProductList>("/api/products?" + query);
// Search-engine tags for a store address (backend/services/seo.js: the same rules as before the redesign)
export const getSeo = cache((path: string) => apiGet<SeoMeta | null>("/api/seo?path=" + encodeURIComponent(path)).catch(() => null));
