// Small shared helpers (same rules as the old store scripts: public/assets/js/store/core.js).
import type { AgeId, PayMethod, Product } from "./types";

export const rs = (n: number | string | null | undefined) => "Rs " + Math.round(Number(n) || 0).toLocaleString("en-US");
export const ageText = (a: string[] = []) => a.map((x) => (x === "9+" ? "9+ yrs" : x + " yrs")).join(", ");

export const AGES: { id: AgeId; label: string; c: "pink" | "gold" | "teal" | "lav"; long: string }[] = [
  { id: "0-2", label: "Baby", c: "pink", long: "Baby · 0–2 years" },
  { id: "3-5", label: "Toddler", c: "gold", long: "Toddler · 3–5 years" },
  { id: "6-8", label: "Kids", c: "teal", long: "Kids · 6–8 years" },
  { id: "9+", label: "Big kids", c: "lav", long: "Big kids · 9+ years" },
];
export const AGE_LONG: Record<string, string> = Object.fromEntries(AGES.map((a) => [a.id, a.long]));

export const METHOD: Record<PayMethod, [string, string]> = {
  cod: ["Cash on Delivery", "Pay in cash when your order arrives."],
  payfast: ["Debit / credit card or wallet (PayFast)", "Pay online on PayFast’s secure page: Visa, Mastercard, UnionPay, JazzCash, Easypaisa, bank account."],
  bank: ["Bank transfer", "Send the amount to our bank account, JazzCash or Easypaisa, then share the transaction ID."],
};
export const PAYOPT: Record<"online" | "cod" | "bank", [string, string]> = {
  online: ["Online payment", "Card, JazzCash, Easypaisa or bank account via PayFast"],
  cod: ["Cash on Delivery", "Pay in cash when your order arrives."],
  bank: ["Bank transfer", "Send the amount to our bank account, then share the transaction ID."],
};

export const onSale = (p: Pick<Product, "price" | "compare_at">) => Boolean(p.compare_at && p.compare_at > p.price);
export const percentOff = (p: Pick<Product, "price" | "compare_at">) => (onSale(p) ? Math.round((1 - p.price / (p.compare_at as number)) * 100) : 0);

export const mapsLink = (q: string) => "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(q);
export const telHref = (phone: string) => "tel:" + phone.replace(/[^\d+]/g, "");

// Figure for the numbers section: exact below 100, then rounded down ("130" → "100+", "2,340" → "2,300+")
export const nice = (n: number) => {
  if (n < 100) return String(n);
  const step = n < 1000 ? 50 : 100;
  return (Math.floor(n / step) * step).toLocaleString("en-US") + "+";
};

export function dateText(d: string | Date) {
  const x = new Date(d);
  return Number.isNaN(x.getTime()) ? "" : x.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
}

// Page-address part → text (safe if it is already decoded)
export const dec = (s: string) => { try { return decodeURIComponent(s); } catch { return s; } };
export const waLink = (number: string, text: string) => (number ? "https://wa.me/" + number + "?text=" + encodeURIComponent(text) : "/contact");
