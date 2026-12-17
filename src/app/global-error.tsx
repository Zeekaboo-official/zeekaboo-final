"use client";
// Last resort when even the page frame (header, footer) could not be drawn, e.g. the shop data did not load.
export default function GlobalError({ reset }: { error: Error; reset(): void }) {
  return (
    <html lang="en">
      <head><title>Zeekaboo | Please try again</title><link rel="stylesheet" href="/assets/fonts/fonts.css" /></head>
      <body style={{ fontFamily: "Nunito, system-ui, sans-serif", color: "#2A1650", textAlign: "center", padding: "12vh 20px", margin: 0, background: "#FFFCF8" }}>
        <img src="/assets/images/logo.svg" alt="Zeekaboo" width={200} height={52} style={{ margin: "0 auto 24px", display: "block" }} />
        <h1 style={{ fontFamily: "Quicksand, sans-serif" }}>The shop is taking a short break</h1>
        <p>Sorry, we could not load the shop just now. Please try again in a moment.</p>
        <button type="button" onClick={() => reset()} style={{ marginTop: 12, padding: "12px 26px", borderRadius: 999, border: 0, background: "#D62D60", color: "#fff", fontWeight: 800, fontSize: 16, cursor: "pointer" }}>Try again</button>
      </body>
    </html>
  );
}
