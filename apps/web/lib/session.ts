import { cookies } from "next/headers";

/** The session cookie of the API (services/api/app/auth/sessions.py). The web app keeps the same cookie. */
export const sessionCookie = "pawkind_session";

/** The logged-in account of GET /auth/me. The shelter fields are null for the moderator. */
export interface Account {
  email: string;
  role: "shelter_member" | "moderator";
  shelter_id: string | null;
  shelter_name: string | null;
  /** A new shelter waits for review and cannot publish (B-62). The moderator decides (B-26). */
  shelter_status: "waiting_for_review" | "approved" | "rejected" | null;
  /** The reason of the rejection of a rejected shelter (B-26), else null. */
  shelter_reason: string | null;
}

/** The Cookie header that gives the API the session of this request, or no header without a session. */
export async function sessionHeaders(): Promise<HeadersInit | undefined> {
  const token = (await cookies()).get(sessionCookie)?.value;
  return token ? { Cookie: `${sessionCookie}=${token}` } : undefined;
}

/**
 * The account of the session: null without a cookie or for 401. "unavailable" when the API does not answer or gives
 * an error, so that a page can show an error state, not the login (B-26).
 */
export async function sessionAccount(): Promise<Account | null | "unavailable"> {
  const headers = await sessionHeaders();
  if (!headers) return null;
  try {
    const init = { headers, cache: "no-store", signal: AbortSignal.timeout(5000) } as const;
    const response = await fetch(`${process.env.API_URL}/auth/me`, init);
    if (response.status === 401) return null;
    return response.ok ? ((await response.json()) as Account) : "unavailable";
  } catch {
    return "unavailable";
  }
}

/** The logged-in account, or null without a valid session or without an answer of the API. */
export async function currentAccount(): Promise<Account | null> {
  const account = await sessionAccount();
  return account === "unavailable" ? null : account;
}
