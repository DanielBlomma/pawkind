/** A GET to services/api. The server reads the address from API_URL at run time. */

/**
 * The limit of a read from the API, also of the session (lib/session.ts). Cloud Run stops the API after a pause, and
 * the first request starts it again. The slowest of four measured starts took 10.1 seconds (B-228).
 */
export const readTimeoutMs = 20_000;

/**
 * The JSON of a GET, "not-found" for 404, or null when the API does not answer or gives an error. The headers can
 * give the session cookie of the logged-in member (lib/session.ts).
 */
export async function apiGet<T>(path: string, headers?: HeadersInit): Promise<T | "not-found" | null> {
  try {
    const response = await fetch(`${process.env.API_URL}${path}`, {
      headers,
      cache: "no-store",
      signal: AbortSignal.timeout(readTimeoutMs),
    });
    if (response.status === 404) return "not-found";
    return response.ok ? ((await response.json()) as T) : null;
  } catch {
    return null;
  }
}
