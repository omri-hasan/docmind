"use client";

import Link from "next/link";
import { useActionState } from "react";
import { cardClass, Field, FormMessage, SubmitButton } from "@/components/form";
import { requestPasswordReset, type AuthState } from "../login/actions";

export function ForgotPasswordForm() {
  const [state, action, pending] = useActionState<AuthState, FormData>(
    requestPasswordReset,
    undefined,
  );

  return (
    <div className={cardClass}>
      <p className="mb-5 text-sm text-muted">
        הזן את כתובת האימייל של החשבון, ונשלח אליך קישור לבחירת סיסמה חדשה.
      </p>
      <form action={action} className="space-y-4">
        <Field label="אימייל" name="email" type="email" autoComplete="email" ltr required />
        <FormMessage error={state?.error} message={state?.message} />
        <SubmitButton pending={pending}>שליחת קישור לאיפוס</SubmitButton>
      </form>
      <p className="mt-5 text-center text-sm">
        <Link href="/login" className="text-primary underline underline-offset-2">
          חזרה להתחברות
        </Link>
      </p>
    </div>
  );
}
