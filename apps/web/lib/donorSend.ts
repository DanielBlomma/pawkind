import { timeoutMs } from "./authPost";
import { clientHeaders } from "./clientHeaders";
import { sessionHeaders } from "./session";

/**
 * A change on a /donor endpoint of the API (B-119) with the session cookie of the donor. True only for a 2xx answer.
 * No answer is false. The API gives each donor only its own data (app/donors/scope.py).
 */
export async function donorSend(method: "POST" | "PUT" | "DELETE", path: string, body?: object): Promise<boolean> {
  try {
    const headers = { ...(await sessionHeaders()), ...(await clientHeaders()), "Content-Type": "application/json" };
    const json = body ? JSON.stringify(body) : undefined;
    const init = { method, headers, body: json, cache: "no-store", signal: AbortSignal.timeout(timeoutMs) } as const;
    return (await fetch(`${process.env.API_URL}/donor${path}`, init)).ok;
  } catch {
    return false;
  }
}
