import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { getSupabaseConfig } from "@/lib/env";
import { isGuestOnlyPath, isProtectedPath } from "@/lib/routes";

/**
 * Refreshes the auth session and does optimistic redirects. This is not the
 * security boundary: every page, action and route handler re-checks the user.
 */
export async function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  let response = NextResponse.next({ request });

  const redirectTo = (path: string, params?: Record<string, string>) => {
    const url = new URL(path, request.url);
    for (const [k, v] of Object.entries(params ?? {})) url.searchParams.set(k, v);
    const redirect = NextResponse.redirect(url);
    response.cookies.getAll().forEach((cookie) => redirect.cookies.set(cookie));
    return redirect;
  };

  const config = getSupabaseConfig();
  if (!config) {
    return isProtectedPath(pathname) ? redirectTo("/login") : response;
  }

  const supabase = createServerClient(config.url, config.key, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll(cookiesToSet, headers) {
        for (const { name, value } of cookiesToSet) request.cookies.set(name, value);
        response = NextResponse.next({ request });
        for (const { name, value, options } of cookiesToSet) {
          response.cookies.set(name, value, options);
        }
        for (const [k, v] of Object.entries(headers ?? {})) response.headers.set(k, v);
      },
    },
  });

  // Must run right after creating the client: this is what refreshes the session.
  const { data } = await supabase.auth.getClaims();
  const signedIn = Boolean(data?.claims);

  if (!signedIn && isProtectedPath(pathname)) {
    return redirectTo("/login", { next: pathname + search });
  }
  if (signedIn && isGuestOnlyPath(pathname)) {
    // A valid token can outlive its account. Pages send those visitors to
    // /login, so ask the auth server before sending them back again.
    const { data: verified } = await supabase.auth.getUser();
    if (verified.user) return redirectTo("/dashboard");
  }
  return response;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|art/|\\.well-known/|favicon.ico|icon.svg|.*\\.(?:png|jpg|svg|webp)$).*)"],
};
