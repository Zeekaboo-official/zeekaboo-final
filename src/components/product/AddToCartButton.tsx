"use client";
import type { Product } from "@/lib/types";
import { useStore } from "@/lib/store";
import { Icon } from "@/components/ui/Icon";

export function AddToCartButton({ product }: { product: Product }) {
  const { add } = useStore();
  const out = product.stock <= 0;
  return (
    <button className="card__add" type="button" disabled={out} onClick={() => add(product, 1)}
      aria-label={out ? `${product.name} is sold out` : `Add ${product.name} to cart`}>
      {out ? "Sold out" : <><Icon name="bag" size={18} weight={2.4} />Add to cart</>}
    </button>
  );
}
