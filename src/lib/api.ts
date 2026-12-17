"use client";
// Browser-side calls to the shop's API (/api/…). The X-Requested-With header is required by the server for every
// change (CSRF protection). Reading (GET) is tried once more after a short pause when the network drops or the server
// has a temporary problem (500/502/503/504); sending (orders, forms…) is never repeated automatically.
// An error carries .status, .ref (error reference shown to the customer and found in the server log) and .fields.
export class ShopError extends Error {
  status = 0; ref?: string; fields?: Record<string, string>;
}
const RETRY = [500, 502, 503, 504];
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

export async function api<T = Record<string, unknown>>(path: string, opts: { method?: string; body?: unknown } = {}): Promise<T> {
  const isForm = opts.body instanceof FormData;
  const json = opts.body !== undefined && !isForm;
  const isGet = !opts.method || opts.method === "GET";
  const send = () => fetch("/api" + path, {
    method: opts.method || "GET", credentials: "same-origin",
    headers: { "X-Requested-With": "zeekaboo", Accept: "application/json", ...(json ? { "Content-Type": "application/json" } : {}) },
    body: json ? JSON.stringify(opts.body) : (opts.body as BodyInit | undefined),
  });
  const offline = () => Object.assign(new ShopError("No connection to the shop. Please check your internet and try again."), { status: 0 });
  let res: Response;
  try { res = await send(); } catch {
    if (!isGet) throw offline();
    await wait(800);
    try { res = await send(); } catch { throw offline(); }
  }
  if (isGet && RETRY.includes(res.status)) { await wait(800); try { res = await send(); } catch { /* keep the first answer */ } }
  let data: Record<string, unknown> = {};
  try { data = await res.json(); } catch { /* not JSON */ }
  if (!res.ok) {
    const err = new ShopError((data.error as string) || (res.status >= 500 ? "Sorry, something went wrong on our side. Please try again in a moment." : "Something went wrong. Please try again."));
    err.status = res.status;
    if (data.fields) err.fields = data.fields as Record<string, string>;
    if (data.ref) err.ref = data.ref as string;
    throw err;
  }
  return data as T;
}
