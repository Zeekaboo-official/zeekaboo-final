// /contact – text from Admin → Pages (link name "contact")
import type { Metadata } from "next";
import { InfoPage, infoMetadata } from "@/components/content/InfoPage";

export async function generateMetadata(): Promise<Metadata> { return infoMetadata("contact", "/contact"); }

export default function Page() { return <InfoPage slug="contact" path="/contact" />; }
