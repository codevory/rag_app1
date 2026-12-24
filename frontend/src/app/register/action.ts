"use server";

import type { AuthState } from "../login/actions";
import { getBackendApiUrl } from "../../lib/auth";

export async function registerAction(
  prevState: AuthState,
  formData: FormData,
): Promise<AuthState> {
  const username = formData.get("username") || "";
  const password = formData.get("password") || "";
  const email = formData.get("email") || "";
  const confirmPw = formData.get("confirmPassword") || "";

  if (password !== confirmPw) {
    return { error: "Password and confirm Password doesn't match" };
  }

  let res: Response;
  try {
    res = await fetch(`${getBackendApiUrl()}/auth/signup`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        username: username,
        password: password,
        email: email,
      }),
      cache: "no-store",
    });
  } catch (err) {
    console.error("Network error:", err);
    return { error: "Could not reach the server. Please try again later." };
  }

  if (res.ok) {
    return { success: "Account created. You can now sign in." };
  }

  // Safely parse the response body (handles both JSON and plain-text errors)
  const contentType = res.headers.get("content-type");
  const isJson = contentType?.includes("application/json");

  // Extract the exact message your Express/PostgreSQL backend sent
  if (!res.ok) {
    if (isJson) {
      const data = await res.json().catch(() => null);
      return {
        error: data?.error || data?.message || `Server error (${res.status})`,
      };
    }

    // Response is HTML or plain text (e.g. Next.js 404/500 page)
    // Log the URL & status on the server so you can debug,
    // but ONLY return a clean string to the UI.
    console.error(
      `Register failed with non-JSON response: ${res.status} ${res.url}`,
    );
    return { error: "Server error. Please try again later." };
  }

  if (!isJson) {
    return { error: "Unexpected response from server." };
  }

  return { error: "Unexpected response from server." };
}
