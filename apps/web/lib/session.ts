import { cookies } from "next/headers";
import { cache } from "react";

import type { Account } from "./account";
import { apiDown } from "./apiDown";
import { readTimeoutMs } from "./apiGet";

/** The session cookie of the API (app/auth/sessions.py). The web app keeps the same cookie. */
export const sessionCookie = "pawkind_session";

export type { Account } from "./account";

/** The limit after the proxy got no data (B-228). The session check can work when a campaign read fails. */
const shortMs = 1000;

/** The Cookie header with the session of this request for the API, or none without a session. */
export async function sessionHeaders(): Promise<HeadersInit | undefined> {
  try {
    const token = (await cookies()).get(sessionCookie)?.value;
    return token ? { Cookie: `${sessionCookie}=${token}` } : undefined;
  } catch {
    return undefined; // Outside a request (for example in a unit test) there is no session.
  }
}

/**
 * The account of the session: null without a cookie or for 401. "unavailable" when the API does not answer or gives
 * an error, so a page can show an error state, not the login (B-26). One read for each request (cache).
 */
export const sessionAccount = cache(async (): Promise<Account | null | "unavailable"> => {
  const headers = await sessionHeaders();
  if (!headers) return null;
  const limit = (await apiDown()) ? shortMs : readTimeoutMs;
  try {
    const init = { headers, cache: "no-store", signal: AbortSignal.timeout(limit) } as const;
    const response = await fetch(`${process.env.API_URL}/auth/me`, init);
    if (response.status === 401) return null;
    return response.ok ? ((await response.json()) as Account) : "unavailable";
  } catch {
    return "unavailable";
  }
});

/** The logged-in account, or null without a valid session or an answer of the API. */
export async function currentAccount(): Promise<Account | null> {
  const account = await sessionAccount();
  return account === "unavailable" ? null : account;
}
