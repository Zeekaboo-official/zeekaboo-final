// Log in (not in search results)
import type { Metadata } from "next";
import { Suspense } from "react";
import { privateMetadata } from "@/lib/seo";
import { AuthBox } from "@/components/account/AuthBox";
import { LoginForm } from "@/components/account/LoginForm";

export async function generateMetadata(): Promise<Metadata> { return privateMetadata("Log in"); }

export default function Page() {
  return (
    <AuthBox icon="user" title="Log in" lead="Log in to check out faster, use your saved addresses and see your orders.">
      <Suspense><LoginForm /></Suspense>
    </AuthBox>
  );
}
