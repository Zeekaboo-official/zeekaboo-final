// Track an order with its number and mobile number (old /track links are redirected here).
import type { Metadata } from "next";
import { TrackForm } from "@/components/order/TrackForm";
import { Icon } from "@/components/ui/Icon";

export async function generateMetadata(): Promise<Metadata> {
  return { title: { absolute: "Track your order | Zeekaboo" } };
}

export default function TrackOrderPage() {
  return (
    <div className="wrap authwrap">
      <div className="panel authbox">
        <span className="authbox__ic" aria-hidden="true"><Icon name="truck" size={30} /></span>
        <h1>Track your order</h1>
        <p className="authbox__lead">Enter the order number from your confirmation and the mobile number you used.</p>
        <TrackForm />
      </div>
    </div>
  );
}
