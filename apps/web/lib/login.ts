"use server";

import { getLocale } from "next-intl/server";
import { cookies } from "next/headers";

import { redirect } from "../i18n/navigation";
import { sessionCookie, sessionHeaders } from "./session";
import { sessionOf } from "./sessionOf";

export type LoginResult = { ok: true } | { error: "wrong" | "unavailable" };

const timeoutMs = 5000;

/**
 * Logs in with POST /auth/login of the API and keeps its session cookie on the web app (HttpOnly). 401 and 422 are a
 * wrong email or password. Nothing logs the input or the token.
 */
export async function logIn(email: string, password: string): Promise<LoginResult> {
  try {
    const response = await fetch(`${process.env.API_URL}/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password }),
      cache: "no-store",
      signal: AbortSignal.timeout(timeoutMs),
    });
    if (response.status === 401 || response.status === 422) return { error: "wrong" };
    const session = response.ok ? sessionOf(response.headers.getSetCookie(), sessionCookie) : null;
    if (!session) return { error: "unavailable" };
    const options = { httpOnly: true, secure: true, sameSite: "lax", path: "/", maxAge: session.maxAge } as const;
    (await cookies()).set(sessionCookie, session.token, options);
    return { ok: true };
  } catch {
    return { error: "unavailable" };
  }
}

/** Ends the session in the API, removes the cookie and opens "For shelters". */
export async function logOut(): Promise<void> {
  const headers = await sessionHeaders();
  if (headers) {
    const init = { method: "POST", headers, cache: "no-store", signal: AbortSignal.timeout(timeoutMs) } as const;
    // Without an answer, the session ends after its lifetime. The cookie goes in all cases.
    await fetch(`${process.env.API_URL}/auth/logout`, init).catch(() => null);
  }
  (await cookies()).delete(sessionCookie);
  redirect({ href: "/shelters", locale: await getLocale() });
}
