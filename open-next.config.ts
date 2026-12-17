import { defineCloudflareConfig } from "@opennextjs/cloudflare";

const config = defineCloudflareConfig({});
// The project's own "npm run build" runs the whole pipeline, so OpenNext calls next build directly.
export default { ...config, buildCommand: "npx next build" };
