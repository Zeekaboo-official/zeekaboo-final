// /terms-and-conditions – text from Admin → Pages (link name "terms")
import type { Metadata } from "next";
import { InfoPage, infoMetadata } from "@/components/content/InfoPage";

export async function generateMetadata(): Promise<Metadata> { return infoMetadata("terms", "/terms-and-conditions"); }

export default function Page() { return <InfoPage slug="terms" path="/terms-and-conditions" />; }
