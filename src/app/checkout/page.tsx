// Checkout (not in search results). The page is drawn in the browser, because the cart lives on the customer's device.
import type { Metadata } from "next";
import { privateMetadata } from "@/lib/seo";
import { Checkout } from "@/components/checkout/Checkout";

export async function generateMetadata(): Promise<Metadata> { return privateMetadata("Checkout"); }

export default function CheckoutPage() { return <Checkout />; }
