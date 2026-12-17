// The visitor's wish list (kept in the browser, or with the customer's account when logged in). Not in search results.
import type { Metadata } from "next";
import { privateMetadata } from "@/lib/seo";
import { Breadcrumbs } from "@/components/ui/Breadcrumbs";
import { WishlistView } from "@/components/wishlist/WishlistView";

export async function generateMetadata(): Promise<Metadata> { return privateMetadata("My wish list"); }

export default function WishlistPage() {
  return (
    <>
      <section className="phead" style={{ ["--tint" as string]: "var(--pink-soft)" }}>
        <div className="wrap phead__in"><div><Breadcrumbs items={[["Home", "/"], ["My wish list"]]} /><h1>My wish list</h1>
          <p className="phead__lead">Toys you have saved for later. Tap the heart on any toy to add it here.</p></div></div>
      </section>
      <div className="wrap section section--tight"><WishlistView /></div>
    </>
  );
}
