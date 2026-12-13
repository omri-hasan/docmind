"use client";

import { useActionState } from "react";
import { cardClass, Field, FormMessage, SubmitButton } from "@/components/form";
import { updatePassword, type AuthState } from "../login/actions";

export function ResetPasswordForm() {
  const [state, action, pending] = useActionState<AuthState, FormData>(
    updatePassword,
    undefined,
  );

  return (
    <div className={cardClass}>
      <form action={action} className="space-y-4">
        <Field
          label="סיסמה חדשה"
          name="password"
          type="password"
          autoComplete="new-password"
          minLength={8}
          hint="לפחות 8 תווים"
          ltr
          required
        />
        <Field
          label="אימות סיסמה"
          name="confirm"
          type="password"
          autoComplete="new-password"
          minLength={8}
          ltr
          required
        />
        <FormMessage error={state?.error} message={state?.message} />
        <SubmitButton pending={pending}>שמירת הסיסמה</SubmitButton>
      </form>
    </div>
  );
}
