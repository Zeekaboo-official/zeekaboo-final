"use client";
// The visitor's wish list and "recently viewed" toys.
//   • Wish list: kept in the browser (zk-wish-v1). For a logged-in customer (once database/migrations/009 is applied)
//     it is kept with the account instead, on every device; anything saved before logging in is added to it once.
//     Whether the visitor is logged in is checked at most every few minutes (sessionStorage), not on every page.
//   • Recently viewed: the last 12 product pages opened in this browser (zk-recent), never sent anywhere.
import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { api, ShopError } from "./api";
import { useHydrated, useStore } from "./store";

const WISH_KEY = "zk-wish-v1";
const RECENT_KEY = "zk-recent";
const MODE_KEY = "zk-wish-mode"; // sessionStorage: { mode: "guest" | "account", ids?, at }
const CHECK_EVERY = 5 * 60 * 1000;
const MAX_WISH = 200;
const MAX_RECENT = 12;

const readIds = (key: string, store: Storage | undefined = typeof localStorage === "undefined" ? undefined : localStorage): number[] => {
  try { const v = JSON.parse(store?.getItem(key) || "[]"); return Array.isArray(v) ? v.map(Number).filter((n) => n > 0) : []; } catch { return []; }
};
const writeIds = (key: string, ids: number[]) => { try { localStorage.setItem(key, JSON.stringify(ids)); } catch { /* private mode */ } };
const readMode = (): { mode: "guest" | "account"; ids?: number[]; at: number } | null => {
  try { const m = JSON.parse(sessionStorage.getItem(MODE_KEY) || "null"); return m && Date.now() - m.at < CHECK_EVERY ? m : null; } catch { return null; }
};
const writeMode = (mode: "guest" | "account", ids?: number[]) => { try { sessionStorage.setItem(MODE_KEY, JSON.stringify({ mode, ids, at: Date.now() })); } catch { /* private mode */ } };
// Call after logging in or out, so the wish list is checked again on the next page
export const forgetWishMode = () => { try { sessionStorage.removeItem(MODE_KEY); } catch { /* private mode */ } };

interface Lists {
  wish: number[]; wishReady: boolean; onAccount: boolean;
  isWished(id: number): boolean;
  toggleWish(p: { id: number; name: string }): void;
  recent: number[];
  viewed(id: number): void;
  resync(): void; // after logging in or out
}
const Ctx = createContext<Lists | null>(null);

export function ListsProvider({ children }: { children: ReactNode }) {
  const { boot, toast } = useStore();
  const [wish, setWish] = useState<number[]>([]);
  const [wishReady, setWishReady] = useState(false);
  const [onAccount, setOnAccount] = useState(false);
  const [recent, setRecent] = useState<number[]>([]);
  const wishRef = useRef(wish);
  wishRef.current = wish;
  const onAccountRef = useRef(false);

  // Is the visitor logged in? Then use (and add to) the account's wish list; otherwise the browser's.
  const sync = useCallback(() => {
    const local = readIds(WISH_KEY);
    const guest = () => { onAccountRef.current = false; setOnAccount(false); setWish(local); };
    if (!boot.wishlistSync) return guest();
    const m = readMode();
    if (m && m.mode === "account" && m.ids) { onAccountRef.current = true; setOnAccount(true); setWish(m.ids); return; }
    if (m) return guest();
    guest();
    api<{ ids: number[]; guest?: boolean }>("/account/wishlist")
      .then(async (r) => {
        if (r.guest) { writeMode("guest"); return; }
        let ids = r.ids;
        const missing = local.filter((id) => !ids.includes(id));
        if (missing.length) ids = (await api<{ ids: number[] }>("/account/wishlist", { method: "POST", body: { ids: missing } })).ids;
        writeIds(WISH_KEY, []); // now kept with the account
        writeMode("account", ids); onAccountRef.current = true;
        setOnAccount(true); setWish(ids);
      })
      .catch((e) => { if (e instanceof ShopError && e.status === 401) writeMode("guest"); });
  }, [boot.wishlistSync]);
  const resync = useCallback(() => { forgetWishMode(); sync(); }, [sync]);

  useEffect(() => {
    setRecent(readIds(RECENT_KEY)); setWishReady(true);
    sync();
    const onStorage = (e: StorageEvent) => {
      if (e.key === WISH_KEY && !onAccountRef.current) setWish(readIds(WISH_KEY));
      if (e.key === RECENT_KEY) setRecent(readIds(RECENT_KEY));
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, [sync]);

  const isWished = useCallback((id: number) => wishRef.current.includes(id), []);

  const toggleWish = useCallback((p: { id: number; name: string }) => {
    const had = wishRef.current.includes(p.id);
    if (!had && wishRef.current.length >= MAX_WISH) return toast(`Your wish list can hold up to ${MAX_WISH} toys`);
    const next = had ? wishRef.current.filter((x) => x !== p.id) : [p.id, ...wishRef.current];
    setWish(next); wishRef.current = next;
    toast(had ? "Removed from your wish list" : "Saved to your wish list");
    if (onAccountRef.current) {
      const call = had ? api<{ ids: number[] }>(`/account/wishlist/${p.id}`, { method: "DELETE" }) : api<{ ids: number[] }>("/account/wishlist", { method: "POST", body: { ids: [p.id] } });
      call.then((r) => { writeMode("account", r.ids); })
        .catch((e) => {
          // logged out meanwhile: keep the list in the browser instead
          if (e instanceof ShopError && e.status === 401) { onAccountRef.current = false; setOnAccount(false); writeIds(WISH_KEY, next); writeMode("guest"); return; }
          setWish(wishRef.current = had ? [p.id, ...next] : next.filter((x) => x !== p.id));
          toast("Your wish list could not be saved. Please try again.");
        });
    } else writeIds(WISH_KEY, next);
  }, [toast]);

  const viewed = useCallback((id: number) => {
    const next = [id, ...readIds(RECENT_KEY).filter((x) => x !== id)].slice(0, MAX_RECENT);
    writeIds(RECENT_KEY, next); setRecent(next);
  }, []);

  return <Ctx.Provider value={{ wish, wishReady, onAccount, isWished, toggleWish, recent, viewed, resync }}>{children}</Ctx.Provider>;
}

const NOT_YET = { wish: [] as number[], wishReady: false, recent: [] as number[] };
// Same rule as useStore: empty until this component has hydrated, so its first drawing matches the server's HTML
export function useLists(): Lists {
  const s = useContext(Ctx);
  const hydrated = useHydrated();
  if (!s) throw new Error("useLists outside ListsProvider");
  return hydrated ? s : { ...s, ...NOT_YET, isWished: () => false };
}
