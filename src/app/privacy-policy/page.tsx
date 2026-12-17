// /privacy-policy – text from Admin → Pages (link name "privacy")
import type { Metadata } from "next";
import { InfoPage, infoMetadata } from "@/components/content/InfoPage";

export async function generateMetadata(): Promise<Metadata> { return infoMetadata("privacy", "/privacy-policy"); }

export default function Page() { return <InfoPage slug="privacy" path="/privacy-policy" />; }
