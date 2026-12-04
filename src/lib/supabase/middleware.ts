import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { canAccessPath, getHomeRouteForRole } from "@/lib/permissions";
import type { Database } from "@/types/database.types";

const PUBLIC_ROUTES = ["/login"] as const;

export function isValidSupabaseConfig(
  url: string | undefined,
  anonKey: string | undefined,
): url is string {
  if (!url || !anonKey) {
    return false;
  }

  const trimmedUrl = url.trim();
  const trimmedKey = anonKey.trim();

  if (!trimmedUrl || !trimmedKey) {
    return false;
  }

  if (trimmedUrl.includes("placeholder") || trimmedKey === "placeholder") {
    return false;
  }

  try {
    const parsed = new URL(trimmedUrl);
    return parsed.protocol === "https:" || parsed.protocol === "http:";
  } catch {
    return false;
  }
}

/**
 * Returns true when public Supabase environment variables are configured
 * (and not build-time placeholder values).
 */
export function isSupabaseConfigured(): boolean {
  return isValidSupabaseConfig(
    process.env.NEXT_PUBLIC_SUPABASE_URL,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
  );
}

function isPublicRoute(pathname: string): boolean {
  return PUBLIC_ROUTES.some((route) => pathname === route || pathname.startsWith(`${route}/`));
}

function isApiRoute(pathname: string): boolean {
  return pathname === "/api" || pathname.startsWith("/api/");
}

function jsonErrorWithCookies(
  supabaseResponse: NextResponse,
  error: string,
  status: 401 | 403,
): NextResponse {
  const jsonResponse = NextResponse.json({ error }, { status });
  supabaseResponse.cookies.getAll().forEach((cookie) => {
    jsonResponse.cookies.set(cookie);
  });
  return jsonResponse;
}

function redirectWithCookies(
  request: NextRequest,
  supabaseResponse: NextResponse,
  pathname: string,
): NextResponse {
  const url = request.nextUrl.clone();
  url.pathname = pathname;
  const redirectResponse = NextResponse.redirect(url);
  supabaseResponse.cookies.getAll().forEach((cookie) => {
    redirectResponse.cookies.set(cookie);
  });
  return redirectResponse;
}

/**
 * Refreshes the Supabase auth session on incoming requests and enforces
 * route-level redirects between public (/login) and protected routes,
 * active-profile validation, and role-based read-only route guards.
 */
export async function updateSession(request: NextRequest): Promise<NextResponse> {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!isValidSupabaseConfig(supabaseUrl, supabaseAnonKey) || !supabaseAnonKey) {
    return NextResponse.next({ request });
  }

  let supabaseResponse = NextResponse.next({ request });

  const supabase = createServerClient<Database>(supabaseUrl, supabaseAnonKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value }) => {
          request.cookies.set(name, value);
        });
        supabaseResponse = NextResponse.next({ request });
        cookiesToSet.forEach(({ name, value, options }) => {
          supabaseResponse.cookies.set(name, value, options);
        });
      },
    },
  });

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { pathname } = request.nextUrl;
  const publicRoute = isPublicRoute(pathname);
  const apiRoute = isApiRoute(pathname);

  if (!user && !publicRoute) {
    if (apiRoute) {
      return jsonErrorWithCookies(supabaseResponse, "Unauthorized", 401);
    }
    return redirectWithCookies(request, supabaseResponse, "/login");
  }

  if (user && publicRoute) {
    return redirectWithCookies(request, supabaseResponse, "/");
  }

  if (user && !publicRoute) {
    const { data: profile, error: profileError } = await supabase
      .from("profiles")
      .select("role, is_active")
      .eq("id", user.id)
      .maybeSingle();

    if (profileError) {
      return supabaseResponse;
    }

    if (!profile || !profile.is_active) {
      await supabase.auth.signOut();
      if (apiRoute) {
        return jsonErrorWithCookies(supabaseResponse, "Unauthorized", 401);
      }
      return redirectWithCookies(request, supabaseResponse, "/login");
    }

    if (!canAccessPath(profile.role, pathname)) {
      const homeRoute = getHomeRouteForRole(profile.role);
      if (homeRoute === "/login") {
        await supabase.auth.signOut();
      }
      if (apiRoute) {
        return jsonErrorWithCookies(
          supabaseResponse,
          homeRoute === "/login" ? "Unauthorized" : "Forbidden",
          homeRoute === "/login" ? 401 : 403,
        );
      }
      return redirectWithCookies(request, supabaseResponse, homeRoute);
    }
  }

  return supabaseResponse;
}
