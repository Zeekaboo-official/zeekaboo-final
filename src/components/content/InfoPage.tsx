// Information pages (About, Shipping & delivery, Returns, Privacy, Terms, Contact and any page made in Admin → Pages).
// The text is written in Admin → Pages; blank lines separate paragraphs. Contact also shows the contact cards and form.
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getBoot, getPage } from "@/lib/server-api";
import { seoMetadata, SeoTags } from "@/lib/seo";
import { mapsLink, telHref, waLink } from "@/lib/format";
import { Breadcrumbs } from "@/components/ui/Breadcrumbs";
import { Icon } from "@/components/ui/Icon";
import { ContactForm } from "./ContactForm";

const ICON: Record<string, string> = { about: "heart", shipping: "truck", returns: "box", privacy: "shield", terms: "info", contact: "mail" };

export async function infoMetadata(slug: string, path: string): Promise<Metadata> {
  if (!(await getPage(slug))) return { title: { absolute: "Zeekaboo | Page not found" }, robots: { index: false, follow: true } };
  return seoMetadata(path);
}

export async function InfoPage({ slug, path }: { slug: string; path: string }) {
  const [pg, boot] = await Promise.all([getPage(slug), getBoot()]);
  if (!pg) notFound();
  const S = boot.settings;
  const paras = pg.body.split(/\n{2,}/).map((p) => p.trim()).filter(Boolean);
  const head = (
    <section className="phead phead--info">
      <div className="wrap phead__in">
        <div>
          <Breadcrumbs items={[["Home", "/"], [pg.title]]} />
          <h1>{pg.title}</h1>
          {slug === "contact" && <p className="phead__lead">Questions about a toy, an order or a gift? Call, WhatsApp or email us, or send a message below. We are happy to help.</p>}
        </div>
        <span className="phead__ic" aria-hidden="true"><Icon name={ICON[slug] || "sparkle"} size={44} weight={2} /></span>
      </div>
    </section>
  );

  if (slug === "contact") {
    const waShow = S.whatsapp ? "+" + S.whatsapp.replace(/^(\d{2})(\d{3})(\d+)$/, "$1 $2 $3") : "";
    return (
      <>
        <SeoTags path={path} />
        {head}
        <div className="wrap cgrid">
          <div className="ccol">
            {S.phone && <div className="ccard"><span className="ccard__ic"><Icon name="phone" /></span><div><h2>Call us</h2><a href={telHref(S.phone)}>{S.phone}</a>{S.hours && <p>{S.hours}</p>}</div></div>}
            {S.whatsapp && <div className="ccard"><span className="ccard__ic ccard__ic--wa"><Icon name="wa" /></span><div><h2>WhatsApp</h2><a href={waLink(S.whatsapp, "Hi Zeekaboo! I have a question.")} target="_blank" rel="noopener">{waShow}</a><p>Questions and gift ideas.</p></div></div>}
            {S.email && <div className="ccard"><span className="ccard__ic ccard__ic--mail"><Icon name="mail" /></span><div><h2>Email</h2><a href={"mailto:" + S.email}>{S.email}</a><p>We reply as soon as we can.</p></div></div>}
            {S.address && <div className="ccard ccard--store"><span className="ccard__ic ccard__ic--pin"><Icon name="pin" /></span><div><h2>Visit our store</h2><p className="ccard__addr">{S.address}</p>{S.hours && <p>Open: {S.hours}</p>}
              <a className="btn btn--teal btn--sm" href={mapsLink(S.mapsQuery || S.address)} target="_blank" rel="noopener"><Icon name="pin" size={16} />Get directions</a></div></div>}
          </div>
          <ContactForm />
        </div>
        {paras.length > 0 && <div className="wrap"><div className="prose prose--after">{paras.map((p, i) => <p key={i}>{p}</p>)}</div></div>}
      </>
    );
  }

  return (
    <>
      <SeoTags path={path} />
      {head}
      <div className="wrap">
        <article className="panel prose">{paras.map((p, i) => <p key={i}>{p}</p>)}</article>
        <div className="info-help">
          <p>Still have a question?</p>
          <a className="btn btn--ghost" href="/contact"><Icon name="mail" size={18} />Contact us</a>
          {S.whatsapp && <a className="btn btn--teal" href={waLink(S.whatsapp, "Hi Zeekaboo! I have a question.")} target="_blank" rel="noopener"><Icon name="wa" size={18} />WhatsApp us</a>}
        </div>
      </div>
    </>
  );
}
