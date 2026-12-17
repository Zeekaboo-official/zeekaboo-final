"use client";
// The shop's shared browser state: start-up data (settings, categories…), the cart, the side panels and the toast.
// The cart is kept in the browser under the same key as before the redesign (zk-cart-v2), so customers keep their cart.
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import type { Boot, Product } from "./types";
import { api } from "./api";

export interface CartInfo { id: number; name: string; slug: string; price: number; stock: number; art: string; color: string; image: string }
export interface CartLine extends CartInfo { qty: number }
interface CartState { items: Record<string, number>; info: Record<string, CartInfo> }
interface Pending { number: string; next: string; sig: string; at: number }

const CART_KEY = "zk-cart-v2";
const PENDING_KEY = "zk-pending";
const EMPTY: CartState = { items: {}, info: {} };

function readCart(): CartState {
  try { const c = JSON.parse(localStorage.getItem(CART_KEY) || "null"); if (c && c.items) return { items: c.items, info: c.info || {} }; } catch { /* private mode */ }
  return EMPTY;
}
const sigOf = (c: CartState) => JSON.stringify(Object.entries(c.items).sort());

export function getPending(): Pending | null {
  try { const p = JSON.parse(localStorage.getItem(PENDING_KEY) || "null"); return p && Date.now() - p.at < 3 * 86400000 ? p : null; } catch { return null; }
}
export function setPending(p: Omit<Pending, "at"> | null) {
  try { if (p) localStorage.setItem(PENDING_KEY, JSON.stringify({ ...p, at: Date.now() })); else localStorage.removeItem(PENDING_KEY); } catch { /* private mode */ }
}

interface Store {
  boot: Boot;
  lines: CartLine[];
  count: number;
  subtotal: number;
  ready: boolean;
  items: Record<string, number>;
  add(p: Product | CartInfo, qty?: number): void;
  setQty(id: number | string, qty: number): void;
  buyNow(p: Product, qty: number): void;
  syncInfo(lines: { id: number; name: string; price: number; stock: number }[]): void;
  clear(): void;
  cartSig(): string;
  orderDone(number: string): void;
  cartOpen: boolean; openCart(): void; closeCart(): void;
  menuOpen: boolean; openMenu(): void; closeMenu(): void;
  toast(text: string): void; toastText: string; toastOn: boolean;
  bumpKey: number;
}

const Ctx = createContext<Store | null>(null);
// false while the page is drawn on the server and while it is being hydrated, true afterwards
const noSubscribe = () => () => {};
export const useHydrated = () => useSyncExternalStore(noSubscribe, () => true, () => false);
const NOT_YET = { ready: false, lines: [] as CartLine[], count: 0, subtotal: 0, items: {} as Record<string, number> };
// The cart lives on the customer's device, so the server draws every page with an empty cart. Parts of a page can be
// hydrated a moment after the cart is loaded (Suspense boundaries); until a component has hydrated it is given the
// empty cart too, so its first drawing matches the server's HTML exactly.
export const useStore = () => {
  const s = useContext(Ctx);
  const hydrated = useHydrated();
  if (!s) throw new Error("useStore outside StoreProvider");
  return hydrated ? s : { ...s, ...NOT_YET };
};
export const useBoot = () => useStore().boot;

const infoOf = (p: Product | CartInfo): CartInfo => ({
  id: p.id, name: p.name, slug: p.slug, price: p.price, stock: p.stock, art: p.art, color: p.color,
  image: "images" in p ? (p.images[0] ? p.images[0].small : "") : p.image,
});

export function StoreProvider({ boot, children }: { boot: Boot; children: ReactNode }) {
  const [cart, setCart] = useState<CartState>(EMPTY);
  const [ready, setReady] = useState(false);
  const [cartOpen, setCartOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [toastText, setToastText] = useState("");
  const [toastOn, setToastOn] = useState(false);
  const [bumpKey, setBumpKey] = useState(0);
  const cartRef = useRef(cart);
  cartRef.current = cart;
  const toastTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  const save = useCallback((c: CartState) => {
    cartRef.current = c;
    setCart(c);
    try { localStorage.setItem(CART_KEY, JSON.stringify(c)); } catch { /* private mode */ }
  }, []);

  const toast = useCallback((t: string) => {
    setToastText(t); setToastOn(true);
    clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToastOn(false), 2400);
  }, []);

  // Load the saved cart, follow changes made in other tabs, and check an online payment that was not confirmed yet
  useEffect(() => {
    setCart(readCart()); setReady(true);
    const onStorage = (e: StorageEvent) => { if (e.key === CART_KEY) setCart(readCart()); };
    window.addEventListener("storage", onStorage);
    const p = getPending();
    if (p && !location.pathname.startsWith("/order/")) {
      const t = new URL(p.next, location.origin).searchParams.get("t") || "";
      api<{ order: { payment_status: string; status: string } }>(`/orders/${encodeURIComponent(p.number)}?t=${encodeURIComponent(t)}`)
        .then((r) => {
          if (r.order.payment_status === "paid") { const c = readCart(); if (sigOf(c) === p.sig) save(EMPTY); setPending(null); }
          else if (r.order.status === "cancelled") setPending(null);
        })
        .catch(() => { /* offline: try again on the next page */ });
    } else if (!p) setPending(null);
    return () => window.removeEventListener("storage", onStorage);
  }, [save]);

  const add = useCallback((p: Product | CartInfo, qty = 1) => {
    if (p.stock <= 0) return toast("Sorry, this toy is out of stock");
    const c = cartRef.current;
    const cur = c.items[p.id] || 0;
    const next = Math.min(p.stock, 99, cur + qty);
    if (next === cur) return toast(`Only ${p.stock} in stock`);
    save({ items: { ...c.items, [p.id]: next }, info: { ...c.info, [p.id]: infoOf(p) } });
    toast(next < cur + qty ? `Added. Only ${p.stock} in stock` : "Added to cart");
    setBumpKey((k) => k + 1);
  }, [save, toast]);

  const setQty = useCallback((id: number | string, qty: number) => {
    const c = cartRef.current;
    const items = { ...c.items };
    const info = c.info[id];
    if (qty <= 0) delete items[id];
    else items[id] = Math.min(qty, info ? Math.max(info.stock, 1) : 99, 99);
    save({ items, info: c.info });
  }, [save]);

  // "Buy now": make sure the cart holds at least this many of the toy (other toys stay), then go to checkout
  const buyNow = useCallback((p: Product, qty: number) => {
    const c = cartRef.current;
    const n = Math.min(Math.max(c.items[p.id] || 0, qty), p.stock, 99);
    save({ items: { ...c.items, [p.id]: n }, info: { ...c.info, [p.id]: infoOf(p) } });
  }, [save]);

  // Checkout: keep the saved cart in step with the live prices and stock from the server
  const syncInfo = useCallback((ls: { id: number; name: string; price: number; stock: number }[]) => {
    const c = cartRef.current; let changed = false;
    const info = { ...c.info };
    for (const l of ls) {
      const i = info[l.id];
      if (i && (i.price !== l.price || i.stock !== l.stock || i.name !== l.name)) { info[l.id] = { ...i, price: l.price, stock: l.stock, name: l.name }; changed = true; }
    }
    if (changed) save({ items: c.items, info });
  }, [save]);

  const clear = useCallback(() => save(EMPTY), [save]);
  const cartSig = useCallback(() => sigOf(cartRef.current), []);
  // Order finished (paid online, or cash on delivery / bank transfer): empty the cart once
  const orderDone = useCallback((number: string) => {
    const p = getPending();
    if (p && p.number === number) { if (p.sig === sigOf(cartRef.current)) save(EMPTY); setPending(null); }
  }, [save]);

  const lines = useMemo(() => Object.entries(cart.items)
    .map(([id, qty]) => ({ ...cart.info[id], qty }))
    .filter((l): l is CartLine => Boolean(l.id) && l.qty > 0), [cart]);

  const value: Store = {
    boot, lines, ready, items: cart.items,
    count: lines.reduce((s, l) => s + l.qty, 0),
    subtotal: lines.reduce((s, l) => s + l.price * l.qty, 0),
    add, setQty, buyNow, syncInfo, clear, cartSig, orderDone,
    cartOpen, openCart: () => { setMenuOpen(false); setCartOpen(true); }, closeCart: () => setCartOpen(false),
    menuOpen, openMenu: () => { setCartOpen(false); setMenuOpen(true); }, closeMenu: () => setMenuOpen(false),
    toast, toastText, toastOn, bumpKey,
  };
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
