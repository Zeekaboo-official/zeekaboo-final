// Forgot your password? (not in search results)
import type { Metadata } from "next";
import { Suspense } from "react";
import { privateMetadata } from "@/lib/seo";
import { AuthBox } from "@/components/account/AuthBox";
import { ForgotForm } from "@/components/account/PasswordForms";

export async function generateMetadata(): Promise<Metadata> { return privateMetadata("Forgot your password?"); }

export default function Page() {
  return (
    <AuthBox icon="mail" title="Forgot your password?" lead="Enter your account email and we'll send you a link to choose a new password.">
      <Suspense><ForgotForm /></Suspense>
    </AuthBox>
  );
}
