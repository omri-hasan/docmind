import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { isSupabaseConfigured, SUPABASE_PUBLISHABLE_KEY, SUPABASE_URL } from "./env";

// Pages anyone can open without signing in.
function isPublicPath(path: string) {
  return (
    path === "/" ||
    path.startsWith("/login") ||
    path.startsWith("/auth") ||
    path.startsWith("/forgot-password") ||
    path.startsWith("/accessibility") ||
    path.startsWith("/privacy") ||
    // Install files: the browser fetches them without the user's session.
    path === "/manifest.webmanifest" ||
    path.startsWith("/icons/") ||
    path.startsWith("/icon") ||
    path.startsWith("/apple-icon")
  );
}

// Where a signed-in user lands, and pages they should skip once signed in.
const HOME = "/library";
const SIGNED_OUT_ONLY = ["/", "/login"];

// Refreshes the Supabase auth session on every request, keeps the auth
// cookies in sync, and sends visitors to the right side of the login wall.
// Pages and Server Actions still verify the user themselves (lib/auth.ts):
// this is a convenience redirect, not the only check.
export async function updateSession(request: NextRequest) {
  let response = NextResponse.next({ request });

  if (!isSupabaseConfigured) return response;

  const supabase = createServerClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({ request });
        cookiesToSet.forEach(({ name, value, options }) =>
          response.cookies.set(name, value, options),
        );
      },
    },
  });

  // Do not add code between createServerClient and getClaims():
  // getClaims() is what refreshes an expired session.
  const { data } = await supabase.auth.getClaims();
  const signedIn = Boolean(data?.claims);
  const path = request.nextUrl.pathname;

  // API routes check the user themselves and answer 401 as JSON; a redirect
  // to the login page would only confuse a fetch() in the browser.
  if (!signedIn && path.startsWith("/api/")) return response;
  if (!signedIn && !isPublicPath(path)) return redirectTo("/login");
  if (signedIn && SIGNED_OUT_ONLY.includes(path)) return redirectTo(HOME);

  return response;

  // A redirect must carry any refreshed auth cookies, or the session is lost.
  function redirectTo(pathname: string) {
    const url = request.nextUrl.clone();
    url.pathname = pathname;
    url.search = "";
    const redirect = NextResponse.redirect(url);
    response.cookies.getAll().forEach((cookie) => redirect.cookies.set(cookie));
    return redirect;
  }
}
