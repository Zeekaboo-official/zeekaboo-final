// A brand's toys: /brand/<web-name> (brands are added in Admin → Brands). Unknown or empty brands → 404.
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getBrand } from "@/lib/server-api";
import { dec } from "@/lib/format";
import { pathWithQuery, seoMetadata, SeoTags } from "@/lib/seo";
import { ShopPage } from "@/components/shop/ShopPage";
import type { Params } from "@/components/shop/shop-state";

type P = { params: Promise<{ slug: string }>; searchParams: Promise<Params> };

export async function generateMetadata({ params, searchParams }: P): Promise<Metadata> {
  const { slug } = await params;
  const b = await getBrand(dec(slug));
  if (!b || !b.count) return { title: { absolute: "Zeekaboo | Page not found" }, robots: { index: false, follow: true } };
  return seoMetadata(pathWithQuery("/brand/" + encodeURIComponent(dec(slug)), await searchParams));
}

export default async function BrandPage({ params, searchParams }: P) {
  const { slug } = await params;
  const brand = await getBrand(dec(slug));
  if (!brand || !brand.count) notFound();
  const sp = await searchParams;
  return (
    <>
      <SeoTags path={pathWithQuery("/brand/" + encodeURIComponent(dec(slug)), sp)} />
      <ShopPage sp={sp} brand={brand} />
    </>
  );
}
