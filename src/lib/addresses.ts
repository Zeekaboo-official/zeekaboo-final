// Page addresses. The rules live in ONE file shared with the Express server and the admin panel:
// public/assets/js/addresses.js. This module gives the storefront typed access to it.
// eslint-disable-next-line @typescript-eslint/no-require-imports
import ADDRjs from "../../public/assets/js/addresses.js";

interface Addr {
  parse(address: string): { file: string; params: URLSearchParams; hash: string } | null;
  clean(file: string, params: URLSearchParams | Record<string, string>): string | null;
  canonical(address: string): string | null;
  url: { product(slug: string): string; category(slug: string): string; brand(slug: string): string; page(slug: string): string; order(no: string, token?: string): string };
  INFO: Record<string, [string, string]>;
  workerPaths: string[];
}
export const ADDR = ADDRjs as unknown as Addr;
export const url = ADDR.url;
