// The frame of a product list page (All toys, search, category, brand): coloured band with breadcrumbs and heading,
// then the filters and results (ShopView). The first 24 toys (and the filter choices) are drawn on the server.
import { getBoot, getProducts } from "@/lib/server-api";
import { tint } from "@/lib/art";
import type { Brand, Category, ProductList } from "@/lib/types";
import { Breadcrumbs } from "@/components/ui/Breadcrumbs";
import { Art } from "@/components/ui/Art";
import { ShopView } from "./ShopView";
import { apiQuery, readState, titleOf, type Params } from "./shop-state";

export async function ShopPage({ sp, category, brand }: { sp: Params; category?: Category; brand?: Omit<Brand, "featured"> }) {
  const boot = await getBoot();
  const state = readState(sp, boot.categories, boot.hasSales, Boolean(category), Boolean(brand));
  let first: ProductList | null = null; let error = "";
  try { first = await getProducts(apiQuery(state, 1, category?.slug, brand?.slug, true)); } catch (e) { error = e instanceof Error ? e.message : ""; console.error("Product list:", e); }
  const sub = category && state.subs.length === 1 ? first?.facets?.subcategories.find((x) => x.slug === state.subs[0]) : undefined;
  const title = sub ? sub.name : category ? category.name : brand ? `${brand.name} toys` : titleOf(state);
  const base = category ? "/category/" + encodeURIComponent(category.slug) : brand ? "/brand/" + encodeURIComponent(brand.slug) : "/shop";
  const crumbs: [string, string?][] = category
    ? (sub ? [["Home", "/"], ["All toys", "/shop"], [category.name, base], [sub.name]] : [["Home", "/"], ["All toys", "/shop"], [category.name]])
    : brand ? [["Home", "/"], ["All toys", "/shop"], [brand.name]] : [["Home", "/"], [title]];
  return (
    <>
      <section className="phead" style={{ ["--tint" as string]: category ? tint(category.color) : "var(--teal-soft)" }}>
        <div className="wrap phead__in">
          <div>
            <Breadcrumbs items={crumbs} />
            <h1>{title}</h1>
            {category?.description ? <p className="phead__lead">{category.description}</p>
              : brand ? <p className="phead__lead">{brand.description || `${brand.count} ${brand.count === 1 ? "toy" : "toys"} from ${brand.name}.`}</p>
              : !category && !state.q ? <p className="phead__lead">Toys, games and gifts for every age – delivered across Pakistan.</p> : null}
          </div>
          {brand?.logo && <div className="phead__art phead__art--logo" aria-hidden="true"><img src={brand.logo} alt="" width={180} height={180} /></div>}
          {category && <div className="phead__art" aria-hidden="true">{category.image ? <img src={category.image} alt="" width={180} height={180} /> : <Art name={category.art} color={category.color} />}</div>}
        </div>
      </section>
      <div className="wrap">
        <ShopView state={state} base={base} category={category || null} brand={brand ? { slug: brand.slug, name: brand.name } : null} categories={boot.categories} hasSales={boot.hasSales} first={first} error={error} />
      </div>
    </>
  );
}
