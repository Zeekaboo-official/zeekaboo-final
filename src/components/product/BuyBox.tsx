"use client";
// Quantity, Add to cart and Buy now (straight to checkout) on the product page.
import { useState } from "react";
import { useRouter } from "next/navigation";
import type { Product } from "@/lib/types";
import { useStore } from "@/lib/store";
import { Icon } from "@/components/ui/Icon";

export function BuyBox({ p }: { p: Product }) {
  const { add, buyNow, toast } = useStore();
  const router = useRouter();
  const [qty, setQty] = useState(1);
  if (p.stock <= 0) return <p className="buy__out"><Icon name="info" size={18} />This toy is sold out right now. Please check back soon.</p>;
  const max = Math.min(p.stock, 99);
  return (
    <div className="buy">
      <div className="qty qty--lg" role="group" aria-label="Quantity">
        <button type="button" onClick={() => setQty(Math.max(1, qty - 1))} disabled={qty <= 1} aria-label="One less"><Icon name="minus" size={18} weight={2.8} /></button>
        <span aria-live="polite">{qty}</span>
        <button type="button" onClick={() => { if (qty >= max) toast(`Only ${p.stock} in stock`); setQty(Math.min(max, qty + 1)); }} aria-label="One more"><Icon name="plus" size={18} weight={2.8} /></button>
      </div>
      <button className="btn btn--pink btn--lg" type="button" onClick={() => add(p, qty)}><Icon name="bag" size={20} weight={2.4} />Add to cart</button>
      <button className="btn btn--teal btn--lg" type="button" onClick={() => { buyNow(p, qty); router.push("/checkout"); }}>Buy now</button>
    </div>
  );
}
