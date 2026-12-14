import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export type CurrentUser = {
  id: string;
  email: string;
  displayName: string;
  isAdmin: boolean;
  isBlocked: boolean;
};

// The one place that reads the signed-in user on the server (Data Access Layer).
// Redirects to /login when there is no valid session. Cached per request.
export const getCurrentUser = cache(async (): Promise<CurrentUser> => {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const claims = data?.claims;
  if (!claims) redirect("/login");

  // "*" so this keeps working before migration 0010 adds role and blocked_at.
  const { data: profile } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", claims.sub)
    .maybeSingle();

  const email = typeof claims.email === "string" ? claims.email : "";
  return {
    id: claims.sub,
    email,
    displayName: profile?.display_name || email,
    isAdmin: profile?.role === "admin" && !profile?.blocked_at,
    isBlocked: Boolean(profile?.blocked_at),
  };
});
