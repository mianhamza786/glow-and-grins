import { NextResponse, type NextRequest } from "next/server";
import { COOKIE_NAME, readRoleFromToken } from "@/lib/auth/token";

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const role = await readRoleFromToken(request.cookies.get(COOKIE_NAME)?.value);

  const guards: { prefix: string; role: string; login: string }[] = [
    { prefix: "/admin", role: "admin", login: "/login/admin" },
    { prefix: "/reception", role: "reception", login: "/login/reception" },
    { prefix: "/doctor", role: "doctor", login: "/login/doctor" },
  ];

  for (const g of guards) {
    if (pathname === g.prefix || pathname.startsWith(`${g.prefix}/`)) {
      if (role !== g.role) {
        const url = request.nextUrl.clone();
        url.pathname = g.login;
        url.searchParams.set("next", pathname);
        return NextResponse.redirect(url);
      }
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/admin/:path*", "/reception/:path*", "/doctor/:path*"],
};
