// The product card used in every product list (home, shop, category, search, "You may also like"): picture, badges,
// age, name (two lines at most), price with old price and % off when on sale, and Add to cart.
import type { Product } from "@/lib/types";
import { ageText, percentOff } from "@/lib/format";
import { url } from "@/lib/addresses";
import { tint } from "@/lib/art";
import { Art } from "@/components/ui/Art";
import { Price } from "./Price";
import { AddToCartButton } from "./AddToCartButton";

const badgeClass = (b: string) => (b === "Sale" ? "badge badge--sale" : b === "New" ? "badge badge--new" : "badge");

export function ProductCard({ p, eager = false }: { p: Product; eager?: boolean }) {
  const img = p.images && p.images[0];
  const off = percentOff(p);
  const href = url.product(p.slug);
  return (
    <article className="card">
      <a className="card__pic" href={href} tabIndex={-1} aria-hidden="true" style={{ ["--tint" as string]: img ? "#fff" : tint(p.color) }}>
        {img
          ? <img src={img.small} alt="" loading={eager ? "eager" : "lazy"} decoding="async" width={600} height={600} />
          : <Art name={p.art} color={p.color} />}
      </a>
      <div className="card__badges">
        {p.badge && <span className={badgeClass(p.badge)}>{p.badge}</span>}
        {p.stock <= 0 && <span className="badge badge--out">Sold out</span>}
      </div>
      {off > 0 && <span className="card__off" aria-hidden="true">-{off}%</span>}
      <div className="card__body">
        {p.ages && p.ages.length > 0 && <span className="card__age">{ageText(p.ages)}</span>}
        <h3 className="card__name"><a href={href}>{p.name}</a></h3>
        <Price price={p.price} compare_at={p.compare_at} />
        <AddToCartButton product={p} />
      </div>
    </article>
  );
}

export function ProductGrid({ items, eagerCount = 0, className = "grid" }: { items: Product[]; eagerCount?: number; className?: string }) {
  return <div className={className}>{items.map((p, i) => <ProductCard key={p.id} p={p} eager={i < eagerCount} />)}</div>;
}
