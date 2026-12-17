// Footer: newsletter, brand and contact details, link columns, social icons, copyright and the ZEEKABOO wordmark.
// Address, hours, phone, email and social links come from Admin → Settings; link lists from src/lib/site.ts.
import type { Boot } from "@/lib/types";
import { SITE } from "@/lib/site";
import { url } from "@/lib/addresses";
import { telHref } from "@/lib/format";
import { Icon } from "@/components/ui/Icon";
import { Newsletter } from "./Newsletter";
import { OpenCartButton } from "./OpenCartButton";

const SOCIAL: [key: "facebook" | "instagram" | "tiktok" | "youtube", label: string, icon: string][] = [
  ["facebook", "Facebook", "fb"], ["instagram", "Instagram", "ig"], ["tiktok", "TikTok", "tt"], ["youtube", "YouTube", "yt"],
];

export function SocialIcons({ social }: { social: Boot["settings"]["social"] }) {
  const list = SOCIAL.filter(([k]) => social && social[k]);
  if (!list.length) return null;
  return <div className="social">{list.map(([k, label, icon]) => <a key={k} href={social[k]} target="_blank" rel="noopener" aria-label={label} title={label}><Icon name={icon} size={20} /></a>)}</div>;
}

export function Footer({ boot }: { boot: Boot }) {
  const S = boot.settings;
  const link = (l: { href: string; label: string }) => (
    <li key={l.href + l.label}>{l.href === "#cart" ? <OpenCartButton>{l.label}</OpenCartButton> : <a href={l.href}>{l.label}</a>}</li>
  );
  return (
    <footer className="ftr">
      <div className="wrap">
        <section className="news glass" aria-labelledby="newsH">
          <div className="news__t">
            <span className="news__ic"><Icon name="mail" size={26} /></span>
            <div><h2 id="newsH">{SITE.newsletter.title}</h2><p>{SITE.newsletter.text}</p></div>
          </div>
          <Newsletter button={SITE.newsletter.button} />
        </section>
      </div>
      <div className="wrap ftr__grid">
        <div className="ftr__brand">
          <a href="/" aria-label={`${S.storeName} home`}><img src="/assets/images/logo-white.svg" alt={S.storeName} width={210} height={55} loading="lazy" decoding="async" /></a>
          {S.tagline && <p className="ftr__tag">{S.tagline}</p>}
          <p className="ftr__desc">Toys, games and gifts for kids of every age, delivered across Pakistan.</p>
          <ul className="ftr__contact">
            {S.address && <li><Icon name="pin" size={18} /><span>{S.address}</span></li>}
            {S.hours && <li><Icon name="clock" size={18} /><span>{S.hours}</span></li>}
            {S.phone && <li><Icon name="phone" size={18} /><a href={telHref(S.phone)}>{S.phone}</a></li>}
            {S.email && <li><Icon name="mail" size={18} /><a href={`mailto:${S.email}`}>{S.email}</a></li>}
          </ul>
          <SocialIcons social={S.social} />
        </div>
        <nav aria-label="Customer support"><h3>Customer support</h3><ul>{SITE.footerSupportLinks.map(link)}</ul></nav>
        <nav aria-label="Shop"><h3>Shop</h3><ul>
          <li><a href="/shop">All toys</a></li>
          {boot.categories.slice(0, SITE.footerShopCount).map((c) => <li key={c.slug}><a href={url.category(c.slug)}>{c.name}</a></li>)}
          <li><a href="/shop?type=sale">Sale</a></li>
        </ul></nav>
        <nav aria-label="Useful links"><h3>Useful links</h3><ul>{SITE.footerUsefulLinks.map(link)}</ul></nav>
      </div>
      <div className="wrap ftr__copy">
        <span>© {new Date().getFullYear()} {S.storeName}. All rights reserved.</span>
        <span className="ftr__pay"><Icon name="lock" size={16} />Secure checkout · Cash on Delivery · Delivery across Pakistan</span>
      </div>
      <div className="ftr__wordmark" aria-hidden="true">
        <svg viewBox="0 0 1000 158" preserveAspectRatio="xMidYMax meet" focusable="false"><text x="500" y="150" textAnchor="middle" textLength="992" lengthAdjust="spacingAndGlyphs">ZEEKABOO</text></svg>
      </div>
    </footer>
  );
}
