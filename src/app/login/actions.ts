"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { authErrorMessage } from "@/lib/auth-errors";
import { createClient } from "@/lib/supabase/server";

// email/fullName are sent back after an error so the form can keep them.
// The password never is.
export type AuthState = { error?: string; message?: string; email?: string; fullName?: string } | undefined;

const MIN_PASSWORD = 8;

// The site's own origin, used to build the links Supabase sends users back to.
async function siteOrigin() {
  const h = await headers();
  const origin = h.get("origin");
  if (origin) return origin;
  const host = h.get("x-forwarded-host") ?? h.get("host");
  const proto = h.get("x-forwarded-proto") ?? "https";
  return `${proto}://${host}`;
}

// Error type, code and HTTP status only: never the email or password.
function logAuthError(step: string, error: { name?: string; code?: string; status?: number }) {
  console.error(`auth: ${step} failed`, error.name, error.code ?? "no-code", error.status ?? "no-status");
}

function field(formData: FormData, name: string) {
  return String(formData.get(name) ?? "").trim();
}

export async function signIn(_prev: AuthState, formData: FormData): Promise<AuthState> {
  const email = field(formData, "email");
  const fullName = undefined;
  const password = String(formData.get("password") ?? "");
  if (!email || !password) return { error: "יש למלא אימייל וסיסמה.", email, fullName };

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) {
    logAuthError("sign-in", error);
    return { error: authErrorMessage(error.code), email, fullName };
  }

  redirect("/library");
}

export async function signUp(_prev: AuthState, formData: FormData): Promise<AuthState> {
  const fullName = field(formData, "fullName");
  const email = field(formData, "email");
  const password = String(formData.get("password") ?? "");
  if (!email || !password) return { error: "יש למלא אימייל וסיסמה.", email, fullName };
  if (password.length < MIN_PASSWORD) {
    return { error: `הסיסמה צריכה להכיל לפחות ${MIN_PASSWORD} תווים.`, email, fullName };
  }

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      data: { full_name: fullName || undefined },
      emailRedirectTo: `${await siteOrigin()}/auth/callback`,
    },
  });
  if (error) {
    logAuthError("sign-up", error);
    return { error: authErrorMessage(error.code), email, fullName };
  }

  // Email confirmation turned off in Supabase: the user is signed in already.
  if (data.session) redirect("/library");

  // Supabase does not reveal whether the address is already registered.
  return {
    message: "שלחנו קישור אישור לכתובת האימייל שלך. לחץ עליו כדי להשלים את ההרשמה.",
  };
}

export async function signInWithGoogle(): Promise<void> {
  const supabase = await createClient();
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: "google",
    options: {
      redirectTo: `${await siteOrigin()}/auth/callback`,
      // Always show Google's account list. Without it, Google silently continues
      // with whichever account is already signed in to this browser.
      queryParams: { prompt: "select_account" },
    },
  });
  if (error || !data.url) redirect("/auth/error");
  redirect(data.url);
}

// Step 1 of "forgot password": email a reset link. The link goes through
// /auth/callback, which signs the user in and sends them to /reset-password.
export async function requestPasswordReset(
  _prev: AuthState,
  formData: FormData,
): Promise<AuthState> {
  const email = field(formData, "email");
  if (!email) return { error: "יש למלא כתובת אימייל." };

  const supabase = await createClient();
  const { error } = await supabase.auth.resetPasswordForEmail(email, {
    redirectTo: `${await siteOrigin()}/auth/callback?next=/reset-password`,
  });
  // Rate limits are worth reporting; anything else gets the same answer, so
  // the form never reveals whether an address has an account.
  if (error?.code?.startsWith("over_")) return { error: authErrorMessage(error.code) };

  return {
    message:
      "אם קיים חשבון עם הכתובת הזו, שלחנו אליה קישור לאיפוס הסיסמה. הקישור תקף לשעה.",
  };
}

// Step 2 of "forgot password": the user arrived from the email link and is
// signed in, so they can set a new password.
export async function updatePassword(_prev: AuthState, formData: FormData): Promise<AuthState> {
  const password = String(formData.get("password") ?? "");
  const confirm = String(formData.get("confirm") ?? "");
  if (password.length < MIN_PASSWORD) {
    return { error: `הסיסמה צריכה להכיל לפחות ${MIN_PASSWORD} תווים.` };
  }
  if (password !== confirm) return { error: "הסיסמאות לא תואמות." };

  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  if (!data?.claims) redirect("/login");

  const { error } = await supabase.auth.updateUser({ password });
  if (error) {
    if (error.code === "same_password") {
      return { error: "הסיסמה החדשה זהה לסיסמה הקודמת. בחר סיסמה אחרת." };
    }
    return { error: authErrorMessage(error.code) };
  }

  redirect("/library");
}

export async function signOut(): Promise<void> {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/login");
}
