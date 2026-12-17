// Search-engine tags for store pages. The values come from backend/services/seo.js through /api/seo (the same rules as
// before the redesign: title, description, canonical address, robots, Open Graph, structured data).
//   seoMetadata(path)  → Next.js metadata (title, description, robots)
//   <SeoTags path />   → canonical link, Open Graph / Twitter tags and JSON-LD (React places the meta tags in <head>)
import "server-only";
import type { Metadata } from "next";
import { getBoot, getSeo } from "./server-api";
import type { SeoMeta } from "./types";
import { JsonLd } from "@/components/ui/JsonLd";

const robotsOf = (r?: string): Metadata["robots"] => {
  if (!r) return undefined;
  return { index: !/noindex/.test(r), follow: !/nofollow/.test(r) };
};

export function toMetadata(m: SeoMeta): Metadata {
  return {
    title: { absolute: m.title },
    description: m.description,
    robots: robotsOf(m.robots),
  };
}

// Pages that are not in search results (checkout, account, order…): own title, "noindex"
export async function privateMetadata(title: string): Promise<Metadata> {
  const boot = await getBoot().catch(() => null);
  const store = boot?.settings.storeName || "Zeekaboo";
  return { title: { absolute: `${title} | ${store}` }, robots: { index: false, follow: true } };
}

export async function seoMetadata(path: string): Promise<Metadata> {
  const m = await getSeo(path);
  if (m) return toMetadata(m);
  const boot = await getBoot().catch(() => null);
  return { title: { absolute: boot?.settings.seo?.title || "Zeekaboo" } };
}

export function SeoTagsFor({ m }: { m: SeoMeta | null }) {
  if (!m) return null;
  return (
    <>
      {/* written here rather than in metadata.alternates: Next.js would drop the "/" at the end of the home address */}
      {m.canonical && <link rel="canonical" href={m.canonical} />}
      <meta property="og:site_name" content="Zeekaboo" />
      <meta property="og:type" content={m.type || "website"} />
      <meta property="og:title" content={m.title} />
      <meta property="og:description" content={m.description} />
      {m.canonical && <meta property="og:url" content={m.canonical} />}
      {m.image && <meta property="og:image" content={m.image} />}
      <meta name="twitter:card" content={m.image ? "summary_large_image" : "summary"} />
      <JsonLd data={m.data} />
    </>
  );
}

export async function SeoTags({ path }: { path: string }) {
  return <SeoTagsFor m={await getSeo(path)} />;
}

// The address a page was asked for, as /api/seo expects it (path + query)
export function pathWithQuery(path: string, searchParams?: Record<string, string | string[] | undefined>) {
  const q = new URLSearchParams();
  for (const [k, v] of Object.entries(searchParams || {})) {
    if (Array.isArray(v)) v.forEach((x) => q.append(k, x)); else if (v !== undefined) q.append(k, v);
  }
  const s = q.toString();
  return path + (s ? "?" + s : "");
}
