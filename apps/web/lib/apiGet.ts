/** A GET to services/api. The server reads the address from API_URL at run time. */

const timeoutMs = 5000;

/** The JSON of a GET, "not-found" for 404, or null when the API does not answer or gives an error. */
export async function apiGet<T>(path: string): Promise<T | "not-found" | null> {
  try {
    const response = await fetch(`${process.env.API_URL}${path}`, {
      cache: "no-store",
      signal: AbortSignal.timeout(timeoutMs),
    });
    if (response.status === 404) return "not-found";
    return response.ok ? ((await response.json()) as T) : null;
  } catch {
    return null;
  }
}
