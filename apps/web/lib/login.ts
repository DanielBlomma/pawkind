"use server";

import { getLocale } from "next-intl/server";
import { cookies } from "next/headers";

import { redirect } from "../i18n/navigation";
import { authPost, timeoutMs } from "./authPost";
import { sessionCookie, sessionHeaders } from "./session";

export type LoginResult = { ok: true } | { error: "wrong" | "tooMany" | "unavailable" };

/**
 * Logs in with POST /auth/login of the API and keeps its session cookie. 401 and 422 are a wrong email or password.
 * 429 is the rate limit of the API (B-33).
 */
export async function logIn(email: string, password: string): Promise<LoginResult> {
  const result = await authPost("/auth/login", { email, password });
  if (result === "ok") return { ok: true };
  if (result === 429) return { error: "tooMany" };
  return { error: result === 401 || result === 422 ? "wrong" : "unavailable" };
}

/**
 * Ends the session in the API, removes the cookie and opens "For shelters", or Discover for a donor (B-119). Only the
 * value true opens Discover: a form without a bound value gives its FormData.
 */
export async function logOut(toDiscover?: unknown): Promise<void> {
  const headers = await sessionHeaders();
  if (headers) {
    const init = { method: "POST", headers, cache: "no-store", signal: AbortSignal.timeout(timeoutMs) } as const;
    // Without an answer, the session ends after its lifetime. The cookie goes in all cases.
    await fetch(`${process.env.API_URL}/auth/logout`, init).catch(() => null);
  }
  (await cookies()).delete(sessionCookie);
  redirect({ href: toDiscover === true ? "/" : "/shelters", locale: await getLocale() });
}
