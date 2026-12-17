// A category: /category/<web-name> (old /c/<name> links are redirected here). Unknown categories → 404.
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getBoot } from "@/lib/server-api";
import { dec } from "@/lib/format";
import { pathWithQuery, seoMetadata, SeoTags } from "@/lib/seo";
import { ShopPage } from "@/components/shop/ShopPage";
import type { Params } from "@/components/shop/shop-state";

type P = { params: Promise<{ slug: string }>; searchParams: Promise<Params> };

async function find(slug: string) {
  const boot = await getBoot();
  return boot.categories.find((c) => c.slug === dec(slug)) || null;
}

export async function generateMetadata({ params, searchParams }: P): Promise<Metadata> {
  const { slug } = await params;
  if (!(await find(slug))) return { title: { absolute: "Zeekaboo | Page not found" }, robots: { index: false, follow: true } };
  return seoMetadata(pathWithQuery("/category/" + encodeURIComponent(dec(slug)), await searchParams));
}

export default async function CategoryPage({ params, searchParams }: P) {
  const { slug } = await params;
  const category = await find(slug);
  if (!category) notFound();
  const sp = await searchParams;
  return (
    <>
      <SeoTags path={pathWithQuery("/category/" + encodeURIComponent(dec(slug)), sp)} />
      <ShopPage sp={sp} category={category} />
    </>
  );
}
