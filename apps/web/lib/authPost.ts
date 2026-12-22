import { cookies } from "next/headers";

import { clientHeaders } from "./clientHeaders";
import { sessionCookie } from "./session";
import { sessionOf } from "./sessionOf";

export const timeoutMs = 5000;

/**
 * POST of JSON to an /auth endpoint of the API (login or sign-up). A 2xx answer with the session cookie keeps the
 * cookie on the web app (HttpOnly) and gives "ok". An error answer gives its status. No answer, or a 2xx without the
 * cookie, gives "unavailable". Nothing logs the body or the token.
 */
export async function authPost(path: string, body: object): Promise<"ok" | "unavailable" | number> {
  try {
    const response = await fetch(`${process.env.API_URL}${path}`, {
      method: "POST",
      headers: { "Content-Type": "application/json", ...(await clientHeaders()) },
      body: JSON.stringify(body),
      cache: "no-store",
      signal: AbortSignal.timeout(timeoutMs),
    });
    if (!response.ok) return response.status;
    const session = sessionOf(response.headers.getSetCookie(), sessionCookie);
    if (!session) return "unavailable";
    const options = { httpOnly: true, secure: true, sameSite: "lax", path: "/", maxAge: session.maxAge } as const;
    (await cookies()).set(sessionCookie, session.token, options);
    return "ok";
  } catch {
    return "unavailable";
  }
}
