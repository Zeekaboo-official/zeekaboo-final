// All toys and search results: /shop, /shop?q=car, /shop?age=0-2&type=sale … (old /search links are redirected here)
import type { Metadata } from "next";
import { pathWithQuery, seoMetadata, SeoTags } from "@/lib/seo";
import { ShopPage } from "@/components/shop/ShopPage";
import type { Params } from "@/components/shop/shop-state";

type P = { searchParams: Promise<Params> };

export async function generateMetadata({ searchParams }: P): Promise<Metadata> {
  return seoMetadata(pathWithQuery("/shop", await searchParams));
}

export default async function Shop({ searchParams }: P) {
  const sp = await searchParams;
  return (
    <>
      <SeoTags path={pathWithQuery("/shop", sp)} />
      <ShopPage sp={sp} />
    </>
  );
}
