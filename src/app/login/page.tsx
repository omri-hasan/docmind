import type { Metadata } from "next";
import { Suspense } from "react";
import { AuthShell } from "@/components/auth-shell";
import { AuthForm } from "./auth-form";
import { DeletedNotice } from "./deleted-notice";

export const metadata: Metadata = { title: "התחברות · DocMind" };

export default function LoginPage() {
  return (
    <AuthShell title="התחברות או הרשמה ל-DocMind" srOnlyTitle>
      <Suspense fallback={null}>
        <DeletedNotice />
      </Suspense>
      <AuthForm />
    </AuthShell>
  );
}
