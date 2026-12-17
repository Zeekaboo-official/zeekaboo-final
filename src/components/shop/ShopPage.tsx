// The frame of a product list page (All toys, search, category): coloured band with breadcrumbs and heading, then the
// filters and results (ShopView). The first 24 toys are drawn on the server.
import { getBoot, getProducts } from "@/lib/server-api";
import { tint } from "@/lib/art";
import type { Category, ProductList } from "@/lib/types";
import { Breadcrumbs } from "@/components/ui/Breadcrumbs";
import { Art } from "@/components/ui/Art";
import { ShopView } from "./ShopView";
import { apiQuery, readState, titleOf, type Params } from "./shop-state";

export async function ShopPage({ sp, category }: { sp: Params; category?: Category }) {
  const boot = await getBoot();
  const state = readState(sp, boot.categories, boot.hasSales, Boolean(category));
  let first: ProductList | null = null; let error = "";
  try { first = await getProducts(apiQuery(state, 1, category?.slug)); } catch (e) { error = e instanceof Error ? e.message : ""; console.error("Product list:", e); }
  const title = category ? category.name : titleOf(state);
  const base = category ? "/category/" + encodeURIComponent(category.slug) : "/shop";
  return (
    <>
      <section className="phead" style={{ ["--tint" as string]: category ? tint(category.color) : "var(--teal-soft)" }}>
        <div className="wrap phead__in">
          <div>
            <Breadcrumbs items={category ? [["Home", "/"], ["All toys", "/shop"], [category.name]] : [["Home", "/"], [title]]} />
            <h1>{title}</h1>
            {category?.description ? <p className="phead__lead">{category.description}</p>
              : !category && !state.q ? <p className="phead__lead">Toys, games and gifts for every age – delivered across Pakistan.</p> : null}
          </div>
          {category && <div className="phead__art" aria-hidden="true">{category.image ? <img src={category.image} alt="" width={180} height={180} /> : <Art name={category.art} color={category.color} />}</div>}
        </div>
      </section>
      <div className="wrap">
        <ShopView state={state} base={base} category={category || null} categories={boot.categories} hasSales={boot.hasSales} first={first} error={error} />
      </div>
    </>
  );
}
