import type { Metadata } from "next";
import { AuthShell } from "@/components/auth-shell";
import { ResetPasswordForm } from "./reset-password-form";

export const metadata: Metadata = { title: "בחירת סיסמה חדשה · DocMind" };

// Reached from the reset email via /auth/callback, which signs the user in.
// Not a public path: the proxy sends visitors without a session to /login.
export default function ResetPasswordPage() {
  return (
    <AuthShell title="בחירת סיסמה חדשה">
      <ResetPasswordForm />
    </AuthShell>
  );
}
