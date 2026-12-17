// Home page hero: first the designed Zeekaboo slides (src/lib/site.ts → heroSlides), then the first slide(s) from
// Admin → Settings → Home page slides. Every figure comes from the shop's real settings.
import type { Boot, HomeData, Slide } from "@/lib/types";
import { SITE } from "@/lib/site";
import { mapsLink, rs } from "@/lib/format";
import { NewsLink } from "@/components/ui/NewsLink";
import { Icon } from "@/components/ui/Icon";
import { HeroSlider } from "./HeroSlider";
import { HERO_ART, SLIDE_ART } from "./hero-art";

function Svg({ svg }: { svg: string }) {
  return <div className="hero__art" aria-hidden="true" dangerouslySetInnerHTML={{ __html: svg }} />;
}

function Title({ first, children }: { first: boolean; children: React.ReactNode }) {
  return first ? <h1 className="hero__h">{children}</h1> : <h2 className="hero__h">{children}</h2>;
}

export function Hero({ boot, home }: { boot: Boot; home: HomeData | null }) {
  const S = boot.settings; const dl = S.delivery;
  const slides: React.ReactNode[] = [];
  const first = () => slides.length === 0;

  for (const k of SITE.heroSlides) {
    if (k === "coming") {
      slides.push(
        <div className="hero__in hero--coming" key="coming"><div className="wrap hero__grid">
          <div className="hero__text">
            <span className="hero__pill"><Icon name="sparkle" size={16} />Coming soon</span>
            <Title first={first()}>New toys are <span className="hl">on the way</span></Title>
            <p>Fresh arrivals, gift ideas and new offers are coming to Zeekaboo. Join our list and be the first to know.</p>
            <div className="hero__ctas"><NewsLink className="btn btn--gold btn--lg">Get notified</NewsLink><a className="btn btn--ghost btn--lg" href="/shop?sort=new">See what&apos;s new</a></div>
          </div>
          <Svg svg={HERO_ART.coming} />
        </div></div>);
    }
    if (k === "delivery") {
      const allFree = !Number(dl.karachiFee) && !Number(dl.otherFee);
      const over = Number(dl.freeOver) || 0;
      if (!allFree && !over) continue; // no free delivery offered: no slide
      slides.push(
        <div className="hero__in hero--delivery" key="delivery"><div className="wrap hero__grid">
          <div className="hero__text">
            <span className="hero__pill"><Icon name="truck" size={16} />{allFree ? "On all orders" : "On orders over " + rs(over)}</span>
            <Title first={first()}><span className="big">Free delivery</span> <span className="hl">across Pakistan</span></Title>
            <p>{allFree ? "Every order is delivered free to your door." : `Spend ${rs(over)} or more and we deliver free to your door.`}{dl.karachiDays ? ` Karachi in ${dl.karachiDays}` : ""}{dl.otherDays ? `, other cities in ${dl.otherDays}.` : "."}</p>
            <div className="hero__ctas"><a className="btn btn--gold btn--lg" href="/shop">Shop now</a><a className="btn btn--ghost btn--lg" href="/shipping-delivery">Delivery details</a></div>
          </div>
          <Svg svg={HERO_ART.delivery} />
        </div></div>);
    }
  }

  // admin slides (an admin slide that only advertises the sale is left out when the offers are already shown)
  const photos = [...(home?.featured || []), ...(home?.fresh || [])].map((p) => p.images[0]?.large).filter(Boolean) as string[];
  const own: Slide[] = S.slides.slice(0, SITE.heroAdminSlides);
  own.forEach((s, j) => {
    const img = s.image || photos[j];
    const isFirst = first();
    slides.push(
      <div className="hero__in hero--admin" key={"a" + s.id}><div className="wrap hero__grid">
        <div className="hero__text">
          {(s.tag || s.sticker) && <span className="hero__pill"><Icon name="star" size={14} />{s.tag || s.sticker}</span>}
          <Title first={isFirst}>{s.title} {s.highlight && <span className="hl">{s.highlight}</span>}</Title>
          {s.text && <p>{s.text}</p>}
          <div className="hero__ctas">
            {s.button && <a className="btn btn--gold btn--lg" href={s.link || "/shop"}>{s.button}</a>}
            {s.art === "store" && <a className="btn btn--ghost btn--lg" href={mapsLink(S.mapsQuery || S.address)} target="_blank" rel="noopener">Get directions</a>}
          </div>
          {s.sticker && s.tag && <p className="hero__note"><Icon name="check" size={18} weight={2.6} />{s.sticker.replace(/\s+/g, " ")}</p>}
        </div>
        {img
          ? <div className="hero__photo"><img src={img} alt={s.image ? `${s.title} ${s.highlight || ""}`.trim() : "Toy from the Zeekaboo shop"} loading={isFirst ? "eager" : "lazy"} /></div>
          : SLIDE_ART[s.art] ? <Svg svg={SLIDE_ART[s.art]} /> : <div className="hero__art hero__mascot" aria-hidden="true"><img src="/assets/images/mark.svg" alt="" width={300} height={300} /></div>}
      </div></div>);
  });

  return <HeroSlider>{slides}</HeroSlider>;
}
