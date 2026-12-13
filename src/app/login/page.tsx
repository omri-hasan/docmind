import type { Metadata } from "next";
import { AuthShell } from "@/components/auth-shell";
import { AuthForm } from "./auth-form";

export const metadata: Metadata = { title: "התחברות · DocMind" };

export default function LoginPage() {
  return (
    <AuthShell title="התחברות או הרשמה ל-DocMind" srOnlyTitle>
      <AuthForm />
    </AuthShell>
  );
}
