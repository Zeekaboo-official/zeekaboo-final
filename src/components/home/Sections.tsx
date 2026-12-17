// Home page sections that are drawn on the server from the shop's real data.
import type { Boot, HomeData, Product } from "@/lib/types";
import { AGES, mapsLink, nice, rs } from "@/lib/format";
import { ProductGrid } from "@/components/product/ProductCard";
import { Section } from "@/components/ui/Section";
import { Icon } from "@/components/ui/Icon";
import { NewsLink } from "@/components/ui/NewsLink";
import { Art } from "@/components/ui/Art";
import { url } from "@/lib/addresses";
import { tint } from "@/lib/art";

// "Why shop with us" – four promises under the hero
export function Trust({ boot }: { boot: Boot }) {
  const pm = boot.paymentMethods;
  const items: [string, string, string, string][] = [
    ["truck", "pink", "Nationwide delivery", "Anywhere in Pakistan"],
    ["cash", "gold", pm.includes("cod") ? "Cash on Delivery" : "Easy payment", pm.includes("payfast") ? "or pay by card & wallet" : "Pay when it arrives"],
    ["shield", "teal", "Secure checkout", pm.includes("payfast") ? "Online payment via PayFast" : "Order online in a few steps"],
    ["gift", "lav", "Gift wrapping", "Ready for birthdays"],
  ];
  return (
    <section className="trust" aria-label="Why shop with us">
      <div className="wrap trust__grid">
        {items.map(([ic, c, t, s]) => (
          <div className={`trust__item t-${c}`} key={t}><span className="trust__ic"><Icon name={ic} size={24} /></span><div><b>{t}</b><span>{s}</span></div></div>
        ))}
      </div>
    </section>
  );
}

// "Shop by age" – four age cards, each with a toy photo for that age when the shop has one
export function ShopByAge({ home }: { home: HomeData | null }) {
  const pic = (id: string) => (home?.ages?.[id] || []).find((p) => p.images[0])?.images[0].small;
  return (
    <Section id="ageH" kicker="Shop by age" title="Find the right toy for every age" text="Choose your child's age to see toys made for that stage." action={<a className="btn btn--ghost" href="/shop">All toys</a>}>
      <div className="ages reveal">
        {AGES.map((a) => {
          const img = pic(a.id);
          return (
            <a key={a.id} className={`agecard agecard--${a.c}`} href={`/shop?age=${encodeURIComponent(a.id)}`}>
              <span className="agecard__pic">{img ? <img src={img} alt="" loading="lazy" decoding="async" /> : <span className="agecard__n">{a.id}</span>}</span>
              <span className="agecard__txt"><b>{a.label}</b><small>{a.id === "9+" ? "9 years and up" : a.id.replace("-", " to ") + " years"}</small><span className="agecard__go">Shop now <Icon name="arrowR" size={18} weight={2.6} /></span></span>
            </a>
          );
        })}
      </div>
    </Section>
  );
}

export function ProductRow({ id, kicker, title, text, href, button, items, band }: { id: string; kicker?: string; title: string; text: string; href: string; button: string; items: Product[]; band?: string }) {
  if (!items.length) return null;
  return (
    <Section id={id} kicker={kicker} title={title} text={text} band={band} action={<a className="btn btn--ghost" href={href}>{button}</a>}>
      <ProductGrid items={items} className="grid grid--4 reveal" />
    </Section>
  );
}

export function AllToys({ items, total }: { items: Product[]; total: number }) {
  if (!items.length) return null;
  return (
    <Section id="allH" kicker="Our shop" title="All toys" text={<>{total ? `${total} ${total === 1 ? "toy" : "toys"} for every age – ` : ""}browse the whole Zeekaboo collection.</>} action={<a className="btn btn--pink" href="/shop">Shop all toys</a>}>
      <ProductGrid items={items} className="grid grid--4 reveal" />
      <p className="more"><a className="btn btn--ghost btn--lg" href="/shop">View all toys <Icon name="arrowR" size={18} weight={2.6} /></a></p>
    </Section>
  );
}

// Wide delivery strip: free delivery and delivery times (Admin → Settings → Delivery)
export function PromoDelivery({ boot }: { boot: Boot }) {
  const dl = boot.settings.delivery; const over = Number(dl.freeOver) || 0;
  const allFree = !Number(dl.karachiFee) && !Number(dl.otherFee);
  const items: [string, string, string][] = [];
  if (allFree || over) items.push(["truck", allFree ? "Free delivery" : "Free delivery over " + rs(over), "All over Pakistan"]);
  if (dl.karachiDays) items.push(["clock", "Karachi in " + dl.karachiDays, dl.otherDays ? "Other cities in " + dl.otherDays : ""]);
  if (!items.length) return null;
  return (
    <section className="strip" aria-labelledby="stripH">
      <div className="wrap"><div className="strip__in reveal">
        <div className="strip__head"><span className="kicker">Zeekaboo delivers</span><h2 id="stripH">Toys delivered to your door</h2><a className="btn btn--gold" href="/shop">Shop now</a></div>
        <ul className="strip__list">{items.map(([ic, t, s]) => <li key={t}><span className="strip__ic"><Icon name={ic} size={28} weight={1.9} /></span><div><b>{t}</b>{s && <span>{s}</span>}</div></li>)}</ul>
      </div></div>
    </section>
  );
}

// New arrivals, Special offers (only with real discounts) and Coming soon (newsletter)
export function PromoPair({ home }: { home: HomeData | null }) {
  const p = home?.promo || { newCount: 0, maxOff: 0, saleCount: 0 };
  const pic = (list?: Product[]) => (list || []).find((q) => q.images[0])?.images[0].small;
  const newPic = pic(home?.fresh);
  return (
    <section className="section" aria-label="Offers">
      <div className="wrap promos reveal">
        {p.newCount > 0 && (
          <a className="promo promo--new" href="/shop?type=new">
            <div><span className="promo__k">Just in</span><h3>New arrivals</h3><p>{p.newCount} new {p.newCount === 1 ? "toy" : "toys"} in the shop</p><span className="promo__go">Shop new toys <Icon name="arrowR" size={18} weight={2.6} /></span></div>
            {newPic ? <img src={newPic} alt="" loading="lazy" /> : <Icon name="sparkle" size={64} weight={1.6} className="promo__ic" />}
          </a>
        )}
        {p.maxOff > 0 && p.saleCount > 0 && (
          <a className="promo promo--sale" href="/shop?type=sale">
            <div><span className="promo__k">Special offers</span><h3>Up to {p.maxOff}% off</h3><p>{p.saleCount} {p.saleCount === 1 ? "toy" : "toys"} with a lower price</p><span className="promo__go">See the offers <Icon name="arrowR" size={18} weight={2.6} /></span></div>
            <span className="promo__pc">{p.maxOff}<small>%<br />OFF</small></span>
          </a>
        )}
        <NewsLink className="promo promo--soon">
          <div><span className="promo__k">Coming soon</span><h3>More toys on the way</h3><p>Join our email list to hear first about new toys and offers.</p><span className="promo__go">Get notified <Icon name="arrowR" size={18} weight={2.6} /></span></div>
          <svg className="promo__gift" viewBox="0 0 64 64" aria-hidden="true"><rect x="10" y="28" width="44" height="30" rx="4" fill="#F7457A" /><rect x="6" y="20" width="52" height="12" rx="3" fill="#FF8FB0" /><rect x="28" y="20" width="8" height="38" fill="#FFB81C" /><path d="M32 20c-6-10-18-10-15-3 2 4 10 3 15 3zM32 20c6-10 18-10 15-3-2 4-10 3-15 3z" fill="#FFB81C" /></svg>
        </NewsLink>
      </div>
    </section>
  );
}

// "Why families choose Zeekaboo" – the brand band with the shop's real facts
export function BrandPromo({ boot }: { boot: Boot }) {
  const S = boot.settings; const over = Number(S.delivery.freeOver) || 0;
  const pays = boot.paymentOptions.map((o) => o.id);
  const facts: [string, string, string][] = [];
  if (boot.categories.length) facts.push(["gift", "Toys for every age", `${boot.categories.length} categories, from baby toys to games and ride-ons.`]);
  facts.push(["truck", "Delivery across Pakistan", over ? `Free delivery on orders over Rs ${over.toLocaleString("en-PK")}.` : "Delivered to your door, anywhere in Pakistan."]);
  if (pays.length) facts.push(["cash", "Easy payment", [pays.includes("online") ? "Secure online payment" : "", pays.includes("cod") ? "cash on delivery" : "", pays.includes("bank") ? "bank transfer" : ""].filter(Boolean).join(", ").replace(/^./, (c) => c.toUpperCase()) + "."]);
  if (S.address) facts.push(["store", "Visit our store", S.address]);
  return (
    <section className="band band--ink brand" aria-labelledby="brandH">
      <div className="blobs" style={{ ["--b1" as string]: "rgba(247,69,122,.45)", ["--b2" as string]: "rgba(34,189,181,.35)" }}><i /><i /></div>
      <div className="wrap brand__grid">
        <div className="brand__main reveal">
          <img className="brand__logo" src="/assets/images/logo-white.svg" alt={S.storeName} width={230} height={60} loading="lazy" decoding="async" />
          <h2 id="brandH">Why families choose Zeekaboo</h2>
          <p>A Karachi toy shop for children of every age – safe, fun toys and gifts, chosen with care.</p>
          <div className="hero__ctas"><a className="btn btn--gold btn--lg" href="/shop">Shop all toys</a><a className="btn btn--ghost btn--lg" href="/about">About us</a></div>
        </div>
        <ul className="brand__facts">{facts.map(([ic, t, x]) => <li key={t} className="glass reveal"><span className="brand__ic"><Icon name={ic} size={24} /></span><div><b>{t}</b><span>{x}</span></div></li>)}</ul>
      </div>
    </section>
  );
}

// Numbers band: product count (live), age groups, delivery, secure checkout – or the owner's own figures (Admin → Settings)
export function Stats({ boot }: { boot: Boot }) {
  const S = boot.settings; const c = boot.counts;
  if (S.statsHidden || !c.products) return null;
  const own = S.stats && S.stats.items && S.stats.items.length ? S.stats.items.map((x) => ({ ...x, text: "" })) : null;
  const items = (own || [
    { value: nice(c.products), label: c.products === 1 ? "Product" : "Products", text: "Toys, games and gifts in our shop." },
    { value: String(AGES.length), label: "Age groups", text: "Toys for " + AGES.map((a) => (a.id === "9+" ? "9+" : a.id.replace("-", "–"))).join(", ").replace(/, ([^,]*)$/, " and $1") + " years." },
  ]).concat([
    { value: "Nationwide", label: "Delivery across Pakistan", text: "To your door, anywhere in Pakistan." },
    { value: "Secure", label: "Secure checkout", text: "Simple, safe ordering." },
  ]).slice(0, 4);
  const title = (S.stats && S.stats.title) || "Zeekaboo in numbers";
  const icons = ["box", "user", "truck", "lock"];
  return (
    <section className="section stats" aria-labelledby="statsH">
      <div className="wrap">
        <h2 id="statsH" className="stats__h reveal">{title}</h2>
        <div className="stats__grid">
          {items.map((x, i) => (
            <div key={i} className={`stat stat--${i} reveal`}>
              <span className="stat__ic"><Icon name={icons[i]} size={22} /></span>
              <div className="stat__n">{x.value}</div>
              {x.label && <h3>{x.label}</h3>}
              {x.text && <p>{x.text}</p>}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

export function VisitStore({ boot, host }: { boot: Boot; host: string }) {
  const S = boot.settings;
  if (!S.address) return null;
  return (
    <section className="section" aria-labelledby="visitH">
      <div className="wrap"><div className="visit reveal">
        <div className="visit__text">
          <span className="kicker">Our store</span>
          <h2 id="visitH">Come and visit us</h2>
          <p>See the toys up close, bring the kids along and get your gifts wrapped.</p>
          <dl className="visit__dl">
            <div><dt><Icon name="pin" size={18} />Address</dt><dd>{S.address}</dd></div>
            {S.hours && <div><dt><Icon name="clock" size={18} />Hours</dt><dd>{S.hours}</dd></div>}
            {S.phone && <div><dt><Icon name="phone" size={18} />Phone</dt><dd>{S.phone}</dd></div>}
            <div><dt><Icon name="bag" size={18} />Shop</dt><dd>Online at {host} or in store</dd></div>
          </dl>
          <div className="hero__ctas"><a className="btn btn--teal" href={mapsLink(S.mapsQuery || S.address)} target="_blank" rel="noopener">Get directions</a><a className="btn btn--ghost" href="/contact">Contact us</a></div>
        </div>
        <div className="visit__art" aria-hidden="true"><img src="/assets/images/mark.svg" alt="" width={260} height={260} loading="lazy" /></div>
      </div></div>
    </section>
  );
}

// "Shop by category": a tile for every category with its photo (or drawing), number of toys and its first types
export function ShopByCategory({ boot }: { boot: Boot }) {
  const cats = boot.categories.filter((c) => c.count > 0);
  if (!cats.length) return null;
  return (
    <Section id="catH" kicker="Shop by category" title="Explore our toy world" text={`${cats.length} categories, from first toys for babies to games for the whole family.`} action={<a className="btn btn--ghost" href="/shop">All toys</a>}>
      <div className="cats reveal">
        {cats.map((c) => (
          <a key={c.slug} className="cattile" href={url.category(c.slug)} style={{ ["--tint" as string]: tint(c.color) }}>
            <span className="cattile__pic">{c.image ? <img src={c.image} alt="" loading="lazy" decoding="async" width={240} height={240} /> : <Art name={c.art} color={c.color} />}</span>
            <span className="cattile__txt"><b>{c.name}</b><small>{c.count} {c.count === 1 ? "toy" : "toys"}</small>
              {c.subs && c.subs.length > 0 && <span className="cattile__subs">{c.subs.slice(0, 3).map((x) => x.name).join(" · ")}</span>}</span>
          </a>
        ))}
      </div>
    </Section>
  );
}

// "Shop by brand": only brands that have toys in the shop (Admin → Brands; "Show on home page" first)
export function ShopByBrand({ boot }: { boot: Boot }) {
  const list = (boot.brands || []).slice().sort((a, b) => Number(Boolean(b.featured)) - Number(Boolean(a.featured)) || b.count - a.count).slice(0, 12);
  if (!list.length) return null;
  return (
    <Section id="brandsH" kicker="Shop by brand" title="Brands families trust" text="Find toys from the makers you know.">
      <div className="brands reveal">
        {list.map((b) => (
          <a key={b.slug} className="brandtile" href={url.brand(b.slug)}>
            {b.logo ? <img src={b.logo} alt={b.name} loading="lazy" width={160} height={80} /> : <b>{b.name}</b>}
            <small>{b.count} {b.count === 1 ? "toy" : "toys"}</small>
          </a>
        ))}
      </div>
    </Section>
  );
}
