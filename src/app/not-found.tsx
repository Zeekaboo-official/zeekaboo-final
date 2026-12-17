// "Page not found" (status 404, kept out of search results)
import type { Metadata } from "next";

export const metadata: Metadata = { title: { absolute: "Zeekaboo | Page not found" }, robots: { index: false, follow: true } };

export default function NotFound() {
  return (
    <div className="wrap empty notfound">
      <img className="mascot" src="/assets/images/mark.svg" alt="" width={150} height={150} />
      <h1>Peekaboo… nothing here!</h1>
      <p>We couldn&apos;t find that page. It may have moved, or the toy may no longer be in our shop.</p>
      <div className="actions"><a className="btn btn--pink" href="/shop">Shop all toys</a><a className="btn btn--ghost" href="/">Home</a></div>
    </div>
  );
}
