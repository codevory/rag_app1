import "server-only";
import { cache } from "react";
import { cookies } from "next/headers";

export interface UserProfile {
  id: string;
  username: string;
  email: string;
  createdAt: string;
  updatedAt: string;
}

export function getBackendApiUrl(): string {
  const apiUrl = process.env.API_URL;
  if (!apiUrl) {
    throw new Error("Missing API_URL environment variable");
  }
  return apiUrl.replace(/\/+$/, "");
}

export const getCurrentUser = cache(async (): Promise<UserProfile | null> => {
  const session = (await cookies()).get("session")?.value;
  if (!session) {
    return null;
  }

  const response = await fetch(`${getBackendApiUrl()}/auth/me`, {
    headers: { Cookie: `session=${session}` },
    cache: "no-store",
  });
  if (response.status === 401) {
    return null;
  }
  if (!response.ok) {
    throw new Error(`Could not load user profile (${response.status})`);
  }

  const body: { user: UserProfile } = await response.json();
  return body.user;
});

export async function storeAuthCookies(response: Response): Promise<void> {
  const responseCookies = response.headers.getSetCookie();
  const cookieStore = await cookies();
  const storedNames = new Set<string>();

  for (const responseCookie of responseCookies) {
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

    cookieStore.set(name, value, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      ...(maxAge === undefined ? {} : { maxAge }),
    });
    storedNames.add(name);
  }

  if (!storedNames.has("session") || !storedNames.has("refreshToken")) {
    throw new Error("Backend did not issue both authentication cookies");
  }
}

export async function clearAuthCookies(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.delete("session");
  cookieStore.delete("refreshToken");
}
