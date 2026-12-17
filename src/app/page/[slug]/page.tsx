// Other information pages made in Admin → Pages: /page/<link-name>. (The six standard pages have their own clean
// addresses – /page/about is redirected to /about by the Worker.) Unknown pages → 404.
import type { Metadata } from "next";
import { dec } from "@/lib/format";
import { InfoPage, infoMetadata } from "@/components/content/InfoPage";

type P = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: P): Promise<Metadata> {
  const slug = dec((await params).slug);
  return infoMetadata(slug, "/page/" + encodeURIComponent(slug));
}

export default async function Page({ params }: P) {
  const slug = dec((await params).slug);
  return <InfoPage slug={slug} path={"/page/" + encodeURIComponent(slug)} />;
}
