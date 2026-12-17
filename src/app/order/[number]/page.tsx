// An order: /order/<number>?t=<private key> (not in search results). Without the right key the order is not shown.
import type { Metadata } from "next";
import { apiGetOr404 } from "@/lib/server-api";
import { privateMetadata } from "@/lib/seo";
import { dec } from "@/lib/format";
import type { Order } from "@/lib/types";
import { OrderView } from "@/components/order/OrderView";

type P = { params: Promise<{ number: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> };
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) || "";

export async function generateMetadata(): Promise<Metadata> { return privateMetadata("Your order"); }

export default async function OrderPage({ params, searchParams }: P) {
  const { number } = await params;
  const sp = await searchParams;
  const t = one(sp.t);
  const d = t ? await apiGetOr404<{ order: Order; bankAccounts: string }>(`/api/orders/${encodeURIComponent(dec(number))}?t=${encodeURIComponent(t)}`) : null;
  if (!d) return (
    <div className="wrap empty">
      <img className="mascot" src="/assets/images/mark.svg" alt="" width={140} height={140} />
      <h1>Order not found</h1>
      <p>Please open the link from your order email again, or find your order with its number and your mobile number.</p>
      <div className="actions"><a className="btn btn--pink" href="/track-order">Track your order</a><a className="btn btn--ghost" href="/contact">Contact us</a></div>
    </div>
  );
  return <OrderView order={d.order} bankAccounts={d.bankAccounts} token={t} isNew={one(sp.new) === "1"} pay={one(sp.pay)} />;
}
