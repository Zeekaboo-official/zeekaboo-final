// My account (not in search results)
import type { Metadata } from "next";
import { Suspense } from "react";
import { privateMetadata } from "@/lib/seo";
import { Breadcrumbs } from "@/components/ui/Breadcrumbs";
import { AccountView } from "@/components/account/AccountView";

export async function generateMetadata(): Promise<Metadata> { return privateMetadata("My account"); }

export default function AccountPage() {
  return (
    <div className="wrap acct">
      <Breadcrumbs items={[["Home", "/"], ["My account"]]} />
      <h1>My account</h1>
      <Suspense><AccountView /></Suspense>
    </div>
  );
}
