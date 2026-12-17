// Choose a new password (not in search results)
import type { Metadata } from "next";
import { Suspense } from "react";
import { privateMetadata } from "@/lib/seo";
import { AuthBox } from "@/components/account/AuthBox";
import { ResetForm } from "@/components/account/PasswordForms";

export async function generateMetadata(): Promise<Metadata> { return privateMetadata("Choose a new password"); }

export default function Page() {
  return (
    <AuthBox icon="lock" title="Choose a new password">
      <Suspense><ResetForm /></Suspense>
    </AuthBox>
  );
}
