import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { isAuth0Configured, getAuth0 } from "@/lib/auth0";

export async function middleware(request: NextRequest) {
  // Allow local UI without Auth0 until credentials are provided
  if (!isAuth0Configured()) {
    return NextResponse.next();
  }
  return getAuth0().middleware(request);
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|sitemap.xml|robots.txt).*)",
  ],
};
