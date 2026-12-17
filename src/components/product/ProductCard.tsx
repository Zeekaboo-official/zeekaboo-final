// The product card used in every product list (home, shop, category, brand, search, wish list, "You may also like"):
// photo (the second photo shows on hover), badges, wish-list heart, brand, age, name (two lines at most), star rating
// from real reviews, price with old price and % off when on sale, and Add to cart.
import type { Product } from "@/lib/types";
import { ageText, percentOff } from "@/lib/format";
import { url } from "@/lib/addresses";
import { tint } from "@/lib/art";
import { Art } from "@/components/ui/Art";
import { Stars } from "@/components/ui/Stars";
import { Price } from "./Price";
import { AddToCartButton } from "./AddToCartButton";
import { WishButton } from "./WishButton";

const badgeClass = (b: string) => (b === "Sale" ? "badge badge--sale" : b === "New" ? "badge badge--new" : b === "Gift idea" ? "badge badge--gift" : "badge");

export function ProductCard({ p, eager = false }: { p: Product; eager?: boolean }) {
  const img = p.images && p.images[0];
  const img2 = p.images && p.images[1];
  const off = percentOff(p);
  const href = url.product(p.slug);
  return (
    <article className={"card" + (img2 ? " card--swap" : "")}>
      <a className="card__pic" href={href} tabIndex={-1} aria-hidden="true" style={{ ["--tint" as string]: img ? "#fff" : tint(p.color) }}>
        {img
          ? <>
            <img src={img.small} alt="" loading={eager ? "eager" : "lazy"} decoding="async" width={600} height={600} />
            {img2 && <img className="card__pic2" src={img2.small} alt="" loading="lazy" decoding="async" width={600} height={600} />}
          </>
          : <Art name={p.art} color={p.color} />}
      </a>
      <div className="card__badges">
        {p.badge && <span className={badgeClass(p.badge)}>{p.badge}</span>}
        {off > 0 && <span className="badge badge--off" aria-hidden="true">-{off}%</span>}
        {p.stock <= 0 && <span className="badge badge--out">Sold out</span>}
      </div>
      <WishButton p={p} className="wish card__wish" />
      <div className="card__body">
        <div className="card__meta">
          {p.brand ? <a className="card__brand" href={url.brand(p.brand.slug)}>{p.brand.name}</a> : null}
          {p.ages && p.ages.length > 0 && <span className="card__age">{ageText(p.ages)}</span>}
        </div>
        <h3 className="card__name"><a href={href}>{p.name}</a></h3>
        {p.rating && p.rating.count > 0 && (
          <a className="card__rating" href={href + "#reviews"} aria-label={`Rated ${p.rating.average} out of 5 from ${p.rating.count} review${p.rating.count === 1 ? "" : "s"}`}>
            <Stars value={p.rating.average} size={13} /><span aria-hidden="true">({p.rating.count})</span>
          </a>
        )}
        <Price price={p.price} compare_at={p.compare_at} />
        <AddToCartButton product={p} />
      </div>
    </article>
  );
}

export function ProductGrid({ items, eagerCount = 0, className = "grid" }: { items: Product[]; eagerCount?: number; className?: string }) {
  return <div className={className}>{items.map((p, i) => <ProductCard key={p.id} p={p} eager={i < eagerCount} />)}</div>;
}
