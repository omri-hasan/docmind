import type { Metadata } from "next";
import { AuthShell } from "@/components/auth-shell";
import { ForgotPasswordForm } from "./forgot-password-form";

export const metadata: Metadata = { title: "שכחתי סיסמה · DocMind" };

export default function ForgotPasswordPage() {
  return (
    <AuthShell title="שכחתי סיסמה">
      <ForgotPasswordForm />
    </AuthShell>
  );
}
