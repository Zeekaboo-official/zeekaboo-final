"use client";
// Shown when a page could not be drawn (for example the database did not answer). The visitor can try again.
import { useEffect } from "react";

export default function PageError({ error, reset }: { error: Error & { digest?: string }; reset(): void }) {
  useEffect(() => { console.error("Page could not be loaded:", error); }, [error]);
  return (
    <div className="wrap empty" role="alert">
      <img className="mascot" src="/assets/images/mark.svg" alt="" width={140} height={140} />
      <h1>This page could not be loaded</h1>
      <p>Sorry, something went wrong on our side. Please try again in a moment.</p>
      <div className="actions"><button className="btn btn--pink" type="button" onClick={() => reset()}>Try again</button><a className="btn btn--ghost" href="/">Back to home</a></div>
      {error.digest && <p className="muted" style={{ fontSize: 13, marginTop: 16 }}>Error reference: {error.digest}</p>}
    </div>
  );
}
