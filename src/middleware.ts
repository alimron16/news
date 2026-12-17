import NextAuth from "next-auth";
import { NextResponse } from "next/server";
import { authConfig } from "@/lib/auth.config";

const { auth } = NextAuth(authConfig);

/**
 * Layer 1 Defense: Edge Middleware protecting `/admin/*` (except `/admin/login`).
 * Layer 2 Defense: `requireAuth()` / `requirePermission()` inside Server Components,
 * Server Actions, and API Routes re-verify `isActive` and `role` in PostgreSQL.
 */
export default auth((req) => {
  const { pathname, search } = req.nextUrl;
  const isLoginPage = pathname === "/admin/login";
  const isAdminRoute = pathname === "/admin" || pathname.startsWith("/admin/");
  const isAuthenticated = Boolean(req.auth?.user?.id);

  if (isLoginPage) {
    if (isAuthenticated) {
      return NextResponse.redirect(new URL("/admin", req.url));
    }
    return NextResponse.next();
  }

  if (isAdminRoute && !isAuthenticated) {
    const loginUrl = new URL("/admin/login", req.url);
    loginUrl.searchParams.set("callbackUrl", `${pathname}${search}`);
    return NextResponse.redirect(loginUrl);
  }

  return NextResponse.next();
});

export const config = {
  matcher: ["/admin/:path*"],
};
