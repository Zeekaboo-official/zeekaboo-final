// A product: /product/<web-name> (old /p/<name> links are redirected here). Unknown or hidden products → 404.
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getBoot, getProduct } from "@/lib/server-api";
import { seoMetadata, SeoTags } from "@/lib/seo";
import { dec, METHOD, PAYOPT, onSale, percentOff, rs } from "@/lib/format";
import { url } from "@/lib/addresses";
import { Breadcrumbs } from "@/components/ui/Breadcrumbs";
import { Icon } from "@/components/ui/Icon";
import { Gallery } from "@/components/product/Gallery";
import { BuyBox } from "@/components/product/BuyBox";
import { ProductGrid } from "@/components/product/ProductCard";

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

  return (
    <>
      <SeoTags path={"/product/" + encodeURIComponent(dec(slug))} />
      <div className="wrap">
        <Breadcrumbs items={[["Home", "/"], p.category ? [p.category.name, url.category(p.category.slug)] : ["All toys", "/shop"], [p.name]]} />
        <div className="pdp">
          <Gallery p={p} />
          <div className="pinfo">
            {p.category && <a className="pinfo__cat" href={url.category(p.category.slug)}>{p.category.name}</a>}
            <h1>{p.name}</h1>
            <div className="pinfo__price">
              <b>{rs(p.price)}</b>
              {sale && <><s aria-label={`Was ${rs(p.compare_at)}`}>{rs(p.compare_at)}</s><span className="pinfo__off">-{percentOff(p)}%</span>
                <span className="pinfo__save">You save {rs((p.compare_at as number) - p.price)}</span></>}
            </div>
            <span className={"stock" + (out ? " stock--out" : low ? " stock--low" : "")}><i aria-hidden="true" />{stockText}</span>
            {desc.length > 0 && <div className="pinfo__desc">{desc.map((x, i) => <p key={i}>{x}</p>)}</div>}
            <BuyBox p={p} />
            <dl className="specs">
              {p.ages.length > 0 && <div><dt>Age</dt><dd>{p.ages.map((a, i) => <span key={a}>{i > 0 && ", "}<a href={"/shop?age=" + encodeURIComponent(a)}>{ageName(a)}</a></span>)}</dd></div>}
              {p.category && <div><dt>Category</dt><dd><a href={url.category(p.category.slug)}>{p.category.name}</a></dd></div>}
              <div><dt>Availability</dt><dd>{stockText}</dd></div>
            </dl>
            <ul className="facts">
              <li><Icon name="truck" /><span><b>Karachi:</b> {ship.karachiFee ? rs(ship.karachiFee) : "free delivery"} · {ship.karachiDays}</span></li>
              <li><Icon name="box" /><span><b>Rest of Pakistan:</b> {ship.otherFee ? rs(ship.otherFee) : "free delivery"} · {ship.otherDays}</span></li>
              {ship.freeOver > 0 && <li><Icon name="gift" /><span>Free delivery on orders over <b>{rs(ship.freeOver)}</b></span></li>}
              {payNames.length > 0 && <li><Icon name="card" /><span>{payNames.join(" · ")}</span></li>}
            </ul>
          </div>
        </div>
      </div>
      {d.related.length > 0 && (
        <section className="band band--lav section" aria-labelledby="related">
          <div className="wrap">
            <div className="sechead">
              <div><span className="kicker">More to love</span><h2 id="related">You may also like</h2><p>More toys from {p.category ? p.category.name : "our shop"}.</p></div>
              {p.category && <a className="btn btn--ghost" href={url.category(p.category.slug)}>See all {p.category.name}</a>}
            </div>
            <ProductGrid items={d.related} className="grid grid--4" />
          </div>
        </section>
      )}
    </>
  );
}
