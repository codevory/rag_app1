// src/proxy.ts
import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

const protectedRoutes = ["/dashboard", "/profile", "/settings"];

function sessionNeedsRefresh(token: string | undefined): boolean {
  if (!token) {
    return true;
  }

  try {
    const payload = token.split(".")[1];
    if (!payload) {
      return true;
    }

    const base64 = payload.replace(/-/g, "+").replace(/_/g, "/");
    const decoded = JSON.parse(
      atob(base64.padEnd(Math.ceil(base64.length / 4) * 4, "=")),
    );
    return (
      typeof decoded.exp !== "number" ||
      decoded.exp <= Math.floor(Date.now() / 1000) + 60
    );
  } catch {
    return true;
  }
}

async function refreshSession(req: NextRequest): Promise<NextResponse | null> {
  const refreshToken = req.cookies.get("refreshToken")?.value;
  if (!refreshToken) {
    return null;
  }

  const apiUrl = process.env.API_URL;
  if (!apiUrl) {
    throw new Error("Missing API_URL environment variable");
  }

  const result = await fetch(`${apiUrl.replace(/\/+$/, "")}/auth/refresh`, {
    method: "POST",
    headers: { Cookie: `refreshToken=${refreshToken}` },
    cache: "no-store",
  });
  if (!result.ok) {
    return null;
  }

  const refreshedCookies = new Map<string, { value: string; maxAge?: number }>();
  for (const responseCookie of result.headers.getSetCookie()) {
    const [cookiePair, ...attributes] = responseCookie.split(";");
    const separator = cookiePair.indexOf("=");
    if (separator < 1) {
      continue;
    }

    const name = cookiePair.slice(0, separator).trim();
    const value = cookiePair.slice(separator + 1).trim();
    if (name !== "session" && name !== "refreshToken") {
      continue;
    }

    const maxAgeAttribute = attributes.find((attribute) =>
      attribute.trim().toLowerCase().startsWith("max-age="),
    );
    const maxAge = maxAgeAttribute
      ? Number(maxAgeAttribute.split("=")[1])
      : undefined;
    if (!value || (maxAge !== undefined && !Number.isFinite(maxAge))) {
      throw new Error(`Backend returned an invalid ${name} cookie`);
    }
    refreshedCookies.set(name, { value, maxAge });
  }

  const session = refreshedCookies.get("session");
  const rotatedRefreshToken = refreshedCookies.get("refreshToken");
  if (!session || !rotatedRefreshToken) {
    throw new Error("Backend did not rotate both authentication cookies");
  }

  const requestCookies = new Map(
    req.cookies.getAll().map(({ name, value }) => [name, value]),
  );
  requestCookies.set("session", session.value);
  requestCookies.set("refreshToken", rotatedRefreshToken.value);

  const requestHeaders = new Headers(req.headers);
  requestHeaders.set(
    "cookie",
    Array.from(requestCookies, ([name, value]) => `${name}=${value}`).join("; "),
  );
  const response = NextResponse.next({ request: { headers: requestHeaders } });
  for (const [name, cookie] of refreshedCookies) {
    response.cookies.set(name, cookie.value, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      ...(cookie.maxAge === undefined ? {} : { maxAge: cookie.maxAge }),
    });
  }
  return response;
}

export async function proxy(req: NextRequest) {
  const session = req.cookies.get("session")?.value; // match your backend cookie name
  const { pathname } = req.nextUrl;

  const isProtectedRoute = protectedRoutes.some((route) =>
    pathname.startsWith(route),
  );

  if (isProtectedRoute && sessionNeedsRefresh(session)) {
    const refreshed = await refreshSession(req);
    if (refreshed) {
      return refreshed;
    }

    const loginUrl = new URL("/login", req.url);
    loginUrl.searchParams.set("from", pathname);
    const response = NextResponse.redirect(loginUrl);
    response.cookies.delete("session");
    response.cookies.delete("refreshToken");
    return response;
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/((?!api|_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};
