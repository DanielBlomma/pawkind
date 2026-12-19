import { cookies } from "next/headers";

import { apiGet } from "./apiGet";

/** The session cookie of the API (services/api/app/auth/sessions.py). The web app keeps the same cookie. */
export const sessionCookie = "pawkind_session";

/** The logged-in account of GET /auth/me. The shelter fields are null for the moderator. */
export interface Account {
  email: string;
  role: "shelter_member" | "moderator";
  shelter_id: string | null;
  shelter_name: string | null;
  /** A new shelter waits for review and cannot publish (B-62). The moderator approves or rejects it (B-26). */
  shelter_status: "waiting_for_review" | "approved" | "rejected" | null;
  /** The reason of the rejection of a rejected shelter (B-26), else null. */
  shelter_reason: string | null;
}

/** The Cookie header that gives the API the session of this request, or no header without a session. */
export async function sessionHeaders(): Promise<HeadersInit | undefined> {
  const token = (await cookies()).get(sessionCookie)?.value;
  return token ? { Cookie: `${sessionCookie}=${token}` } : undefined;
}

/** The logged-in account, or null without a valid session or when the API does not answer. */
export async function currentAccount(): Promise<Account | null> {
  const headers = await sessionHeaders();
  if (!headers) return null;
  const account = await apiGet<Account>("/auth/me", headers);
  return account && account !== "not-found" ? account : null;
}
