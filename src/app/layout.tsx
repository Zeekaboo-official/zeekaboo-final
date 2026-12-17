// The frame of every storefront page: top bar, header with categories, the page, footer, cart and menu panels.
// The admin panel (public/admin/) is separate and unchanged.
import type { Metadata, Viewport } from "next";
import { Suspense } from "react";
import "@/styles/globals.css";
import { getBoot } from "@/lib/server-api";
import { StoreProvider } from "@/lib/store";
import { ListsProvider } from "@/lib/lists";
import { AnnouncementBar } from "@/components/layout/AnnouncementBar";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { CartDrawer } from "@/components/layout/CartDrawer";
import { MenuDrawer } from "@/components/layout/MenuDrawer";
import { Toast } from "@/components/layout/Toast";

// Every page is drawn for each visit with the current stock, prices and settings
export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  metadataBase: new URL(process.env.BASE_URL || "https://zeekaboo.com"),
  // defaults for pages that set nothing else (the same wording the store pages had before the redesign)
  title: { absolute: "Zeekaboo" },
  description: "Zeekaboo – a colourful toy shop in Karachi. Toys for every age, delivered across Pakistan.",
  icons: { icon: [{ url: "/assets/icons/favicon.svg", type: "image/svg+xml" }] },
  formatDetection: { telephone: false },
};
export const viewport: Viewport = { themeColor: "#F7457A", width: "device-width", initialScale: 1 };

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const boot = await getBoot();
  return (
    <html lang="en">
      <head>
        <link rel="preload" href="/assets/fonts/nunito.woff2" as="font" type="font/woff2" crossOrigin="anonymous" />
        <link rel="preload" href="/assets/fonts/quicksand.woff2" as="font" type="font/woff2" crossOrigin="anonymous" />
        <link rel="stylesheet" href="/assets/fonts/fonts.css" />
      </head>
      <body>
        <StoreProvider boot={boot}><ListsProvider>
          <a className="skip" href="#main">Skip to content</a>
          <AnnouncementBar messages={boot.settings.announcements || []} />
          <Suspense fallback={<div className="hdr" style={{ height: 136 }} />}><Header /></Suspense>
          <main id="main" tabIndex={-1}>{children}</main>
          <Footer boot={boot} />
          <CartDrawer />
          <Suspense><MenuDrawer /></Suspense>
          <Toast />
        </ListsProvider></StoreProvider>
      </body>
    </html>
  );
}
