// A product: /product/<web-name> (old /p/<name> links are redirected here). Unknown or hidden products → 404.
// Photo gallery with zoom · brand, rating, price and savings, stock, SKU · quantity, Add to cart, Buy now, wish list ·
// key features · delivery · tabs (Description, Specifications, Reviews, Shipping & returns) · frequently bought
// together (real orders only) · you may also like · recently viewed.
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getBoot, getProduct } from "@/lib/server-api";
import { seoMetadata, SeoTags } from "@/lib/seo";
import { dateText, dec, METHOD, PAYOPT, onSale, percentOff, rs } from "@/lib/format";
import { url } from "@/lib/addresses";
import { Breadcrumbs } from "@/components/ui/Breadcrumbs";
import { Icon } from "@/components/ui/Icon";
import { Stars } from "@/components/ui/Stars";
import { Gallery } from "@/components/product/Gallery";
import { BuyBox } from "@/components/product/BuyBox";
import { WishButton } from "@/components/product/WishButton";
import { ProductGrid } from "@/components/product/ProductCard";
import { ProductTabs } from "@/components/product/ProductTabs";
import { ReviewForm } from "@/components/product/ReviewForm";
import { BoughtTogether } from "@/components/product/BoughtTogether";
import { RecentlyViewed, TrackView } from "@/components/product/RecentlyViewed";

type P = { params: Promise<{ slug: string }> };
const ageName = (a: string) => (a === "9+" ? "9+ years" : a + " years");

export async function generateMetadata({ params }: P): Promise<Metadata> {
  const { slug } = await params;
  if (!(await getProduct(dec(slug)))) return { title: { absolute: "Zeekaboo | Page not found" }, robots: { index: false, follow: true } };
  return seoMetadata("/product/" + encodeURIComponent(dec(slug)));
}

export default async function ProductPage({ params }: P) {
  const { slug } = await params;
  const [d, boot] = await Promise.all([getProduct(dec(slug)), getBoot()]);
  if (!d) notFound();
  const p = d.product;
  const S = boot.settings; const ship = S.delivery;
  const out = p.stock <= 0; const low = !out && p.stock <= (S.lowStockAlert || 3);
  const stockText = out ? "Out of stock" : low ? `Only ${p.stock} left` : "In stock";
  const sale = onSale(p);
  const payNames = (boot.paymentOptions || []).filter((o) => o.available).map((o) => (PAYOPT[o.id] || METHOD[o.method] || [o.id])[0].replace(/ \(.*\)$/, ""));
  const desc = (p.description || "").split(/\n{2,}/).map((x) => x.trim()).filter(Boolean);
  const features = p.features || [];
  const rv = d.reviews || { items: [], summary: null };
  const sum = rv.summary;
  const catHref = p.category ? url.category(p.category.slug) : "/shop";
  const subHref = p.category && p.subcategory ? `${catHref}?sub=${encodeURIComponent(p.subcategory.slug)}` : "";

  const specs: [string, React.ReactNode][] = [
    ...(p.brand ? [["Brand", <a key="b" href={url.brand(p.brand.slug)}>{p.brand.name}</a>] as [string, React.ReactNode]] : []),
    ...(p.sku ? [["SKU", p.sku] as [string, React.ReactNode]] : []),
    ...(p.category ? [["Category", <a key="c" href={catHref}>{p.category.name}</a>] as [string, React.ReactNode]] : []),
    ...(p.subcategory ? [["Type", <a key="s" href={subHref}>{p.subcategory.name}</a>] as [string, React.ReactNode]] : []),
    ...(p.ages.length ? [["Age", <span key="a">{p.ages.map((a, i) => <span key={a}>{i > 0 && ", "}<a href={"/shop?age=" + encodeURIComponent(a)}>{ageName(a)}</a></span>)}</span>] as [string, React.ReactNode]] : []),
    ...(p.specs || []).filter(([k]) => !/^recommended age$/i.test(k)).map(([k, v]) => [k, v] as [string, React.ReactNode]),
    ["Availability", stockText],
  ];

  const delivery = (
    <ul className="facts">
      <li><Icon name="truck" /><span><b>Karachi:</b> {ship.karachiFee ? rs(ship.karachiFee) : "free delivery"} · {ship.karachiDays}</span></li>
      <li><Icon name="box" /><span><b>Rest of Pakistan:</b> {ship.otherFee ? rs(ship.otherFee) : "free delivery"} · {ship.otherDays}</span></li>
      {ship.freeOver > 0 && <li><Icon name="gift" /><span>Free delivery on orders over <b>{rs(ship.freeOver)}</b></span></li>}
      {payNames.length > 0 && <li><Icon name="card" /><span>{payNames.join(" · ")}</span></li>}
    </ul>
  );

  const tabs = [
    {
      id: "description", label: "Description",
      content: (
        <div className="prose">
          {desc.length > 0 ? desc.map((x, i) => <p key={i}>{x}</p>) : <p>{p.name}.</p>}
          {features.length > 0 && <><h3>Key features</h3><ul className="ticks">{features.map((f) => <li key={f}><Icon name="check" size={18} weight={3} />{f}</li>)}</ul></>}
        </div>
      ),
    },
    {
      id: "specifications", label: "Specifications",
      content: <table className="spectable"><tbody>{specs.map(([k, v]) => <tr key={k}><th scope="row">{k}</th><td>{v}</td></tr>)}</tbody></table>,
    },
    {
      id: "reviews", label: <>Reviews{sum ? <span className="ptabs__n">{sum.count}</span> : null}</>,
      content: (
        <div className="prev">
          <div className="prev__sum">
            {sum ? (
              <>
                <b className="prev__avg">{sum.average.toFixed(1)}</b>
                <Stars value={sum.average} size={20} />
                <span>{sum.count} rating{sum.count === 1 ? "" : "s"}</span>
                <ul className="prev__bars">
                  {[5, 4, 3, 2, 1].map((n, i) => (
                    <li key={n}><span>{n} ★</span><span className="prev__bar"><i style={{ width: `${(sum.counts[i] / sum.count) * 100}%` }} /></span><span>{sum.counts[i]}</span></li>
                  ))}
                </ul>
              </>
            ) : <p className="muted">No reviews of this toy yet. Bought it? Tell other families what you think.</p>}
            <ReviewForm slug={p.slug} name={p.name} />
          </div>
          {rv.items.length > 0 && (
            <ul className="prev__list">
              {rv.items.map((r) => (
                <li key={r.id} className="prev__item">
                  <div className="prev__top">
                    {r.rating ? <Stars value={r.rating} size={15} /> : null}
                    {r.title && <b>{r.title}</b>}
                  </div>
                  <p>{r.text}</p>
                  <p className="prev__by">{r.name}{r.place ? `, ${r.place}` : ""}{(r.review_date || r.created) ? ` · ${dateText((r.review_date || r.created) as string)}` : ""}
                    {r.verified && <span className="prev__ver"><Icon name="check" size={14} weight={3} />Verified purchase</span>}</p>
                </li>
              ))}
            </ul>
          )}
        </div>
      ),
    },
    {
      id: "shipping", label: "Shipping & returns",
      content: (
        <div className="prose">
          <h3>Delivery</h3>
          {delivery}
          <h3>Returns & exchange</h3>
          <p>Something not right? See our <a href="/returns-refunds">returns &amp; exchange policy</a> or <a href="/contact">contact us</a> and we will help.</p>
          <p><a href="/shipping-delivery">Shipping &amp; delivery details</a> · <a href="/track-order">Track your order</a></p>
        </div>
      ),
    },
  ];

  return (
    <>
      <SeoTags path={"/product/" + encodeURIComponent(dec(slug))} />
      <TrackView id={p.id} />
      <div className="wrap">
        <Breadcrumbs items={[["Home", "/"], p.category ? [p.category.name, catHref] : ["All toys", "/shop"], ...(p.subcategory && subHref ? [[p.subcategory.name, subHref] as [string, string]] : []), [p.name]]} />
        <div className="pdp">
          <Gallery p={p} />
          <div className="pinfo">
            <div className="pinfo__top">
              {p.brand ? <a className="pinfo__brand" href={url.brand(p.brand.slug)}>{p.brand.name}</a> : p.category && <a className="pinfo__cat" href={catHref}>{p.category.name}</a>}
              {p.subcategory && <a className="pinfo__sub" href={subHref}>{p.subcategory.name}</a>}
            </div>
            <h1>{p.name}</h1>
            <div className="pinfo__rating">
              {sum ? <a href="#reviews"><Stars value={sum.average} size={17} /><span>{sum.average.toFixed(1)} · {sum.count} review{sum.count === 1 ? "" : "s"}</span></a>
                : <a href="#reviews" className="muted">No reviews yet · Write the first one</a>}
            </div>
            <div className="pinfo__price">
              <b>{rs(p.price)}</b>
              {sale && <><s aria-label={`Was ${rs(p.compare_at)}`}>{rs(p.compare_at)}</s><span className="pinfo__off">-{percentOff(p)}%</span>
                <span className="pinfo__save">You save {rs((p.compare_at as number) - p.price)}</span></>}
            </div>
            <div className="pinfo__stock">
              <span className={"stock" + (out ? " stock--out" : low ? " stock--low" : "")}><i aria-hidden="true" />{stockText}</span>
              {p.sku && <span className="pinfo__sku">SKU: {p.sku}</span>}
              {p.ages.length > 0 && <span className="pinfo__age">Ages {p.ages.map(ageName).join(", ").replace(/ years(?=,)/g, "")}</span>}
            </div>
            {features.length > 0
              ? <ul className="pinfo__feat">{features.slice(0, 4).map((f) => <li key={f}><Icon name="check" size={16} weight={3} />{f}</li>)}</ul>
              : desc[0] && <p className="pinfo__lead">{desc[0]}</p>}
            <BuyBox p={p} />
            <WishButton p={p} className="wish wish--text" withText />
            {delivery}
          </div>
        </div>
        <ProductTabs tabs={tabs} />
        {d.together && d.together.length > 0 && <BoughtTogether p={p} items={d.together} />}
      </div>
      {d.related.length > 0 && (
        <section className="band band--lav section" aria-labelledby="related">
          <div className="wrap">
            <div className="sechead">
              <div><span className="kicker">More to love</span><h2 id="related">You may also like</h2><p>More {p.subcategory ? p.subcategory.name.toLowerCase() : "toys"} from {p.category ? p.category.name : "our shop"}.</p></div>
              {p.category && <a className="btn btn--ghost" href={catHref}>See all {p.category.name}</a>}
            </div>
            <ProductGrid items={d.related.slice(0, 8)} className="grid grid--4" />
          </div>
        </section>
      )}
      <RecentlyViewed exclude={p.id} />
    </>
  );
}
