"use client";
// "Recently viewed": the last toys opened in this browser (kept only on this device). The product page also records
// the toy being viewed. Hidden when there is nothing to show.
import { useEffect, useState } from "react";
import type { Product, ProductList } from "@/lib/types";
import { api } from "@/lib/api";
import { useLists } from "@/lib/lists";
import { ProductGrid } from "./ProductCard";

export function TrackView({ id }: { id: number }) {
  const { viewed } = useLists();
  useEffect(() => { viewed(id); }, [id, viewed]);
  return null;
}

export function RecentlyViewed({ exclude, title = "Recently viewed", max = 4 }: { exclude?: number; title?: string; max?: number }) {
  const { recent, wishReady } = useLists();
  const [items, setItems] = useState<Product[]>([]);
  const ids = recent.filter((x) => x !== exclude).slice(0, max);
  const key = ids.join(",");
  useEffect(() => {
    if (!key) { setItems([]); return; }
    let stale = false;
    api<ProductList>(`/products?ids=${key}&limit=${max}`).then((r) => {
      if (stale) return;
      const order = key.split(",").map(Number);
      setItems(r.items.sort((a, b) => order.indexOf(a.id) - order.indexOf(b.id)));
    }).catch(() => {});
    return () => { stale = true; };
  }, [key, max]);
  if (!wishReady || !items.length) return null;
  return (
    <section className="section" aria-labelledby="recentV">
      <div className="wrap">
        <div className="sechead"><div><span className="kicker">Picked up where you left off</span><h2 id="recentV">{title}</h2></div></div>
        <ProductGrid items={items} className="grid grid--4" />
      </div>
    </section>
  );
}
