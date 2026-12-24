// app/login/actions.ts
"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import {
  clearAuthCookies,
  getBackendApiUrl,
  storeAuthCookies,
} from "../../lib/auth";

export type AuthState = {
  error?: string;
  success?: string;
  fieldErrors?: Record<string, string>; // Optional: for per-input errors
} | null;

export async function loginAction(
  prevState: AuthState,
  formData: FormData,
): Promise<AuthState> {
  const username = String(formData.get("username") || "");
  const password = String(formData.get("password") || "");

  let res: Response;

  try {
    res = await fetch(`${getBackendApiUrl()}/auth/signin`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ username: username, password: password }),
      cache: "no-store",
    });
  } catch (err) {
    // Only triggers on network failures (server down, DNS error, timeout)
    console.error("Network error:", err);
    return {
      error: "Could not reach the server. Please try again later.",
    };
  }

  // Safely parse the response body (handles both JSON and plain-text errors)
  const contentType = res.headers.get("content-type");
  const data = contentType?.includes("application/json")
    ? await res.json()
    : await res.text();

  if (!res.ok) {
    // Extract the exact message your Express/PostgreSQL backend sent
    const serverMessage =
      typeof data === "object" && data !== null
        ? data.error || data.message
        : data;

    return {
      error: serverMessage || `Request failed with status ${res.status}`,
      fieldErrors: typeof data === "object" ? data?.fieldErrors : undefined,
    };
  }

  try {
    await storeAuthCookies(res);
  } catch (err) {
    console.error("Could not persist authentication cookies:", err);
    return { error: "Could not start your session. Please try again." };
  }

  redirect("/dashboard");
}

export async function logoutAction(): Promise<void> {
  const cookieStore = await cookies();
  const session = cookieStore.get("session")?.value;
  const refreshToken = cookieStore.get("refreshToken")?.value;

  try {
    const response = await fetch(`${getBackendApiUrl()}/auth/logout`, {
      method: "POST",
      headers: {
        Cookie: [
          session ? `session=${session}` : "",
          refreshToken ? `refreshToken=${refreshToken}` : "",
        ]
          .filter(Boolean)
          .join("; "),
      },
      cache: "no-store",
    });
    if (!response.ok) {
      console.error(`Backend logout failed with status ${response.status}`);
    }
  } catch (err) {
    console.error("Could not revoke backend session during logout:", err);
  }

  await clearAuthCookies();
  redirect("/login");
}
