// /shipping-delivery – text from Admin → Pages (link name "shipping")
import type { Metadata } from "next";
import { InfoPage, infoMetadata } from "@/components/content/InfoPage";

export async function generateMetadata(): Promise<Metadata> { return infoMetadata("shipping", "/shipping-delivery"); }

export default function Page() { return <InfoPage slug="shipping" path="/shipping-delivery" />; }
