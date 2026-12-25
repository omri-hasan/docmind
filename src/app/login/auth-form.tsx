"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { cardClass, Field, FormMessage, SubmitButton } from "@/components/form";
import { signIn, signInWithGoogle, signUp, type AuthState } from "./actions";

type Mode = "login" | "signup";

export function AuthForm() {
  const [mode, setMode] = useState<Mode>("login");
  const [loginState, loginAction, loginPending] = useActionState<AuthState, FormData>(
    signIn,
    undefined,
  );
  const [signupState, signupAction, signupPending] = useActionState<AuthState, FormData>(
    signUp,
    undefined,
  );

  const isLogin = mode === "login";
  const state = isLogin ? loginState : signupState;

  return (
    <div className={cardClass}>
      {/* Two toggle buttons rather than ARIA tabs: simpler and fully keyboard-accessible. */}
      <div role="group" aria-label="בחירת פעולה" className="mb-6 grid grid-cols-2 rounded-xl bg-stone-100 p-1">
        <ModeButton active={isLogin} onClick={() => setMode("login")}>
          התחברות
        </ModeButton>
        <ModeButton active={!isLogin} onClick={() => setMode("signup")}>
          הרשמה
        </ModeButton>
      </div>

      <form action={signInWithGoogle}>
        <button
          type="submit"
          className="flex w-full items-center justify-center gap-3 rounded-xl border border-stone-500 bg-white px-4 py-3 font-medium transition hover:bg-stone-50"
        >
          <GoogleIcon />
          {isLogin ? "התחברות עם Google" : "הרשמה עם Google"}
        </button>
      </form>

      <div className="my-5 flex items-center gap-3 text-sm text-muted">
        <span aria-hidden="true" className="h-px flex-1 bg-border" />
        או עם אימייל
        <span aria-hidden="true" className="h-px flex-1 bg-border" />
      </div>

      <form key={mode} action={isLogin ? loginAction : signupAction} className="space-y-4">
        {!isLogin && (
          <Field
            label="שם מלא"
            name="fullName"
            type="text"
            autoComplete="name"
            defaultValue={signupState?.fullName}
            optional
          />
        )}
        {/* After an error the action returns what was typed, so the form keeps it. */}
        <Field
          label="אימייל"
          name="email"
          type="email"
          autoComplete="email"
          defaultValue={state?.email}
          ltr
          required
        />
        <Field
          label="סיסמה"
          name="password"
          type="password"
          autoComplete={isLogin ? "current-password" : "new-password"}
          minLength={isLogin ? undefined : 8}
          hint={isLogin ? undefined : "לפחות 8 תווים"}
          ltr
          required
        />

        {isLogin && (
          <p className="text-sm">
            <Link href="/forgot-password" className="text-primary underline underline-offset-2">
              שכחתי סיסמה
            </Link>
          </p>
        )}

        <FormMessage error={state?.error} message={state?.message} />

        <SubmitButton pending={isLogin ? loginPending : signupPending}>
          {isLogin ? "התחברות" : "יצירת חשבון"}
        </SubmitButton>
      </form>
    </div>
  );
}

function ModeButton({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={`rounded-lg py-2 text-sm font-medium transition ${
        active ? "bg-card text-primary shadow" : "text-muted hover:text-foreground"
      }`}
    >
      {children}
    </button>
  );
}

function GoogleIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true" focusable="false">
      <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z" />
      <path fill="#FF3D00" d="m6.3 14.7 6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" />
      <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-7.9l-6.5 5C9.5 39.6 16.2 44 24 44z" />
      <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z" />
    </svg>
  );
}
