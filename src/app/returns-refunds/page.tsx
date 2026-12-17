// /returns-refunds – text from Admin → Pages (link name "returns")
import type { Metadata } from "next";
import { InfoPage, infoMetadata } from "@/components/content/InfoPage";

export async function generateMetadata(): Promise<Metadata> { return infoMetadata("returns", "/returns-refunds"); }

export default function Page() { return <InfoPage slug="returns" path="/returns-refunds" />; }
