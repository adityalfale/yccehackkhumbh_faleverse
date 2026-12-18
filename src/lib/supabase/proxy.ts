import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { isAuthRoute, isProtectedRoute } from "@/lib/auth/rbac";
import { getPublicEnvConfig } from "@/lib/env";
import type { Database } from "@/types/database";

export interface RouteAccessDecision {
  action: "allow" | "redirect";
  destination?: string;
}

/**
 * Determines whether a request should proceed or redirect based on route protection and session state.
 */
export function evaluateRouteAccess(params: {
  pathname: string;
  isAuthenticated: boolean;
  supabaseConfigured: boolean;
}): RouteAccessDecision {
  const { pathname, isAuthenticated, supabaseConfigured } = params;

  if (isProtectedRoute(pathname) && (!supabaseConfigured || !isAuthenticated)) {
    const search = new URLSearchParams({ redirectTo: pathname });
    if (!supabaseConfigured) {
      search.set("reason", "unconfigured");
    }
    return {
      action: "redirect",
      destination: `/login?${search.toString()}`,
    };
  }

  if (isAuthRoute(pathname) && supabaseConfigured && isAuthenticated) {
    return {
      action: "redirect",
      destination: "/dashboard",
    };
  }

  return { action: "allow" };
}

/**
 * Refreshes Supabase SSR session cookies and enforces protected/auth route redirects.
 */
export async function updateSessionAndGuardRoutes(
  request: NextRequest,
): Promise<NextResponse> {
  const pathname = request.nextUrl.pathname;
  const { supabaseUrl, supabaseAnonKey } = getPublicEnvConfig();

  if (!supabaseUrl || !supabaseAnonKey) {
    const decision = evaluateRouteAccess({
      pathname,
      isAuthenticated: false,
      supabaseConfigured: false,
    });

    if (decision.action === "redirect" && decision.destination) {
      return NextResponse.redirect(new URL(decision.destination, request.url));
    }

    return NextResponse.next({ request });
  }

  let response = NextResponse.next({ request });

  const supabase = createServerClient<Database>(supabaseUrl, supabaseAnonKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value }) => {
          request.cookies.set(name, value);
        });
        response = NextResponse.next({ request });
        cookiesToSet.forEach(({ name, value, options }) => {
          response.cookies.set(name, value, options);
        });
      },
    },
  });

  // Always validate the authenticated user via getUser() rather than trusting unverified session cookies.
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const decision = evaluateRouteAccess({
    pathname,
    isAuthenticated: Boolean(user),
    supabaseConfigured: true,
  });

  if (decision.action === "redirect" && decision.destination) {
    const redirectResponse = NextResponse.redirect(
      new URL(decision.destination, request.url),
    );
    response.cookies.getAll().forEach((cookie) => {
      redirectResponse.cookies.set(cookie);
    });
    return redirectResponse;
  }

  return response;
}
