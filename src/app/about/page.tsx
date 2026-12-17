// /about – text from Admin → Pages (link name "about")
import type { Metadata } from "next";
import { InfoPage, infoMetadata } from "@/components/content/InfoPage";

export async function generateMetadata(): Promise<Metadata> { return infoMetadata("about", "/about"); }

export default function Page() { return <InfoPage slug="about" path="/about" />; }
