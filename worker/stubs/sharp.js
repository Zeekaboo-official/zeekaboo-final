// The "sharp" image library is native code and cannot run on Cloudflare Workers.
// wrangler.jsonc points "sharp" to this file; backend/services/storage.js uses Cloudflare Images / byte checks there instead.
module.exports = function sharp() {
  throw new Error('sharp is not available on Cloudflare Workers');
};
