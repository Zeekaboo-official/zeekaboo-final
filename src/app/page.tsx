// Home page: the sections listed in src/lib/site.ts → homeSections, in that order. Everything comes from one
// request (GET /api/home, cached on the server). Product rows never repeat a toy: Best sellers → New arrivals →
// Recently added each show toys not shown above, trimmed to full rows of 4. If the toy lists cannot be loaded,
// the page is still shown (slider, age cards, reviews, store details) with a short note instead of the toy rows.
import type { Metadata } from "next";
import { getBoot, getHome } from "@/lib/server-api";
import { seoMetadata, SeoTags } from "@/lib/seo";
import { SITE } from "@/lib/site";
import type { HomeData, Product } from "@/lib/types";
import { Hero } from "@/components/home/Hero";
import { AllToys, BrandPromo, ProductRow, PromoDelivery, PromoPair, ShopByAge, Stats, Trust, VisitStore } from "@/components/home/Sections";
import { Reviews } from "@/components/home/Reviews";
import { Videos } from "@/components/home/Videos";
import { Icon } from "@/components/ui/Icon";

export async function generateMetadata(): Promise<Metadata> { return seoMetadata("/"); }

export default async function HomePage() {
  const boot = await getBoot();
  let home: HomeData | null = null;
  try { home = await getHome(); } catch (e) { console.error("Home page toys could not be loaded:", e); }

  const shown = new Set<number>();
  const take = (list: Product[] = [], max = 8) => {
    let items = list.filter((p) => !shown.has(p.id)).slice(0, max);
    if (items.length > 4) items = items.slice(0, items.length - (items.length % 4));
    items.forEach((p) => shown.add(p.id));
    return items;
  };
  const browse = (list: Product[] = [], max = 8) => list.filter((p) => !shown.has(p.id)).concat(list.filter((p) => shown.has(p.id))).slice(0, max);
  const best = take(home?.best);
  const fresh = take(home?.fresh);
  const all = browse(home?.all || [], 8);
  const recent = take(home?.recent);
  const host = new URL(process.env.BASE_URL || "https://zeekaboo.com").host.replace(/^www\./, "");
  const today = new Date().toISOString().slice(0, 10);

  const SECTIONS: Record<string, React.ReactNode> = {
    hero: <Hero boot={boot} home={home} />,
    trust: <Trust boot={boot} />,
    shopByAge: <ShopByAge home={home} />,
    bestSellers: <ProductRow id="bestH" kicker="Families love these" title="Best sellers" text="The toys families order most." href="/shop?sort=best" button="See all best sellers" items={best} />,
    newArrivals: <ProductRow id="newH" kicker="Just landed" title="New arrivals" text="The latest toys and games added to our shop." href="/shop?type=new&sort=new" button="See all new arrivals" items={fresh} band="aqua" />,
    allToys: <AllToys items={all} total={home?.allCount || 0} />,
    promoDelivery: <PromoDelivery boot={boot} />,
    promoPair: <PromoPair home={home} />,
    reviews: <Reviews boot={boot} home={home} today={today} />,
    videos: <Videos videos={boot.settings.videos} />,
    recentlyAdded: <ProductRow id="recentH" kicker="Just added" title="Recently added" text="The newest toys in our shop." href="/shop?sort=new" button="See all, newest first" items={recent} />,
    brandPromo: <BrandPromo boot={boot} />,
    stats: <Stats boot={boot} />,
    visitStore: <VisitStore boot={boot} host={host} />,
  };

  return (
    <>
      <SeoTags path="/" />
      {SITE.homeSections.map((name, i) => (
        <div key={name} className="home-sec" data-section={name}>
          {i === 1 && !home && (
            <div className="wrap" style={{ marginTop: 24 }}>
              <div className="notice notice--warn" role="status"><Icon name="info" />
                <p>Our toy lists could not be loaded just now. Please try again in a moment. <a className="textlink" href="/shop">See all toys</a></p>
              </div>
            </div>
          )}
          {SECTIONS[name]}
        </div>
      ))}
    </>
  );
}
