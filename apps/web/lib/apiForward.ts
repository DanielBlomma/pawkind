import { clientHeaders } from "./clientHeaders";
import { sameOrigin } from "./forwardChecks";
import { sessionHeaders } from "./session";

/** The headers of the API answer that the browser needs: the type of the body, and the cache rules of a photo. */
const kept = ["content-type", "cache-control", "x-content-type-options"];
/** A photo or an evidence file of the API is at most 5 MB (app/photos/clean.py), so a bigger body cannot pass. */
const maxBody = 6 * 1024 * 1024;
const timeoutMs = 15_000;

const answer = (status: number, detail: string) => Response.json({ detail }, { status });

/**
 * Sends the browser request to the API with the session cookie and the client headers (B-75). The body goes as it
 * is, with its Content-Type (also the multipart boundary). A change from another origin gives 403; no answer, 502.
 */
export async function forward(request: Request, path: string | null): Promise<Response> {
  if (path === null) return answer(404, "Not found");
  const change = request.method !== "GET";
  if (change && !sameOrigin(request)) return answer(403, "Wrong origin");
  if (Number(request.headers.get("content-length")) > maxBody) return answer(413, "Too large");
  const headers = new Headers({ ...(await sessionHeaders()), ...(await clientHeaders()) });
  const type = request.headers.get("content-type");
  if (type) headers.set("content-type", type);
  try {
    const body = change && request.body ? await request.arrayBuffer() : undefined;
    const init = { method: request.method, headers, body, cache: "no-store" as const };
    const response = await fetch(`${process.env.API_URL}${path}`, { ...init, signal: AbortSignal.timeout(timeoutMs) });
    const out = new Headers();
    for (const [name, value] of response.headers) if (kept.includes(name)) out.set(name, value);
    return new Response(response.status === 204 ? null : response.body, { status: response.status, headers: out });
  } catch {
    return answer(502, "The API does not answer");
  }
}
