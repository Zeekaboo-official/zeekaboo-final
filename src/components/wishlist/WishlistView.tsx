"use client";
// Wish list page: the saved toys (live prices and stock), "Add all to cart", and a note on where the list is kept.
import { useEffect, useState } from "react";
import type { Product, ProductList } from "@/lib/types";
import { api } from "@/lib/api";
import { useLists } from "@/lib/lists";
import { useStore } from "@/lib/store";
import { Icon } from "@/components/ui/Icon";
import { ProductGrid } from "@/components/product/ProductCard";

export function WishlistView() {
  const { wish, wishReady, onAccount } = useLists();
  const { add, toast } = useStore();
  const [items, setItems] = useState<Product[] | null>(null);
  const [err, setErr] = useState(false);
  const key = wish.slice(0, 60).join(",");

  useEffect(() => {
    if (!wishReady) return;
    if (!key) { setItems([]); return; }
    let stale = false;
    api<ProductList>(`/products?ids=${key}&limit=60`)
      .then((r) => { if (stale) return; const order = key.split(",").map(Number); setItems(r.items.sort((a, b) => order.indexOf(a.id) - order.indexOf(b.id))); setErr(false); })
      .catch(() => { if (!stale) setErr(true); });
    return () => { stale = true; };
  }, [key, wishReady]);

  // a toy removed from the list disappears at once (without waiting for the server)
  const shown = (items || []).filter((p) => wish.includes(p.id));
  if (err) return <div className="empty" role="alert"><p>Your wish list could not be loaded. Please check your connection and try again.</p></div>;
  if (!wishReady || items === null) return <div className="grid grid--4 skel" aria-busy="true" aria-label="Loading your wish list">{[0, 1, 2, 3].map((i) => <div key={i} className="skel__card" />)}</div>;
  if (!shown.length) return (
    <div className="empty">
      <span className="empty__ic"><Icon name="heart" size={44} weight={2} /></span>
      <h2>Your wish list is empty</h2>
      <p>Tap the heart on any toy to save it here for later.</p>
      <div className="actions"><a className="btn btn--pink" href="/shop">Browse toys</a></div>
    </div>
  );
  const inStock = shown.filter((p) => p.stock > 0);
  return (
    <>
      <div className="wlbar">
        <p>{shown.length} saved {shown.length === 1 ? "toy" : "toys"}{onAccount ? " · saved to your account" : <> · kept on this device. <a href="/login?next=/wishlist">Log in</a> to keep it on every device.</>}</p>
        {inStock.length > 0 && <button className="btn btn--pink" type="button" onClick={() => { inStock.forEach((p) => add(p, 1)); toast(`${inStock.length} toy${inStock.length === 1 ? "" : "s"} added to cart`); }}><Icon name="bag" size={18} weight={2.4} />Add {inStock.length === shown.length ? "all" : `${inStock.length} in stock`} to cart</button>}
      </div>
      <ProductGrid items={shown} className="grid grid--4" />
    </>
  );
}
