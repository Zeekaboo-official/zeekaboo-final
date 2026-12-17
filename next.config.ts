import type { NextConfig } from "next";

const BACKEND = process.env.ZK_API_ORIGIN || "http://127.0.0.1:3000";

const nextConfig: NextConfig = {
  poweredByHeader: false,
  // Search-engine tags always go in <head> of the first response (no "streamed" metadata), for every visitor
  htmlLimitedBots: /.*/,
  // Development only: Next.js would remove the "/" at the end of /admin/ while Express adds it back (endless
  // redirects). On Cloudflare these addresses never reach Next.js, and old "…/" store addresses are redirected
  // by the Worker, so production keeps the default.
  skipTrailingSlashRedirect: process.env.NODE_ENV === "development",
  // `npm run dev:web` (next dev on port 3001): the backend paths are passed to the Express server (npm run dev:node).
  // On Cloudflare the Worker (worker/index.js) sends these paths to Express itself, so this is only used in development.
  async rewrites() {
    if (process.env.NODE_ENV !== "development") return [];
    return ["/api/:p*", "/pay/:p*", "/uploads/:p*", "/media/:p*", "/admin/", "/admin/:p+", "/admin", "/healthz", "/sitemap.xml", "/robots.txt"]
      .map((source) => ({ source, destination: BACKEND + source }));
  },
};
export default nextConfig;
