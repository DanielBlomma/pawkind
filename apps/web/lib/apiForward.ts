import { clientHeaders } from "./clientHeaders";
import { sameOrigin } from "./forwardChecks";
import { BodyTooLarge, limitedBody } from "./limitedBody";
import { sessionHeaders } from "./session";

/** The headers that the browser needs, also for a safe download (B-156). */
const kept = ["content-type", "cache-control", "x-content-type-options", "content-disposition", "content-security-policy"];
const timeoutMs = 15_000;

const answer = (status: number, detail: string) => Response.json({ detail }, { status });

/**
 * Sends the browser request to the API with the session cookie and the client headers (B-75). The body goes as it
 * is, with its Content-Type (also the multipart boundary). Another origin gives 403; a body above 6 MB,
 * 413; no answer, 502.
 */
export async function forward(request: Request, path: string | null): Promise<Response> {
  if (path === null) return answer(404, "Not found");
  const change = request.method !== "GET";
  if (change && !sameOrigin(request)) return answer(403, "Wrong origin");
  try {
    const body = await limitedBody(request);
    const headers = new Headers({ ...(await sessionHeaders()), ...(await clientHeaders()) });
    const type = request.headers.get("content-type");
    if (type) headers.set("content-type", type);
    const init = { method: request.method, headers, body, cache: "no-store" as const };
    const response = await fetch(`${process.env.API_URL}${path}`, { ...init, signal: AbortSignal.timeout(timeoutMs) });
    const out = new Headers();
    for (const [name, value] of response.headers) if (kept.includes(name)) out.set(name, value);
    return new Response(response.status === 204 ? null : response.body, { status: response.status, headers: out });
  } catch (error) {
    if (error instanceof BodyTooLarge) return answer(413, "Too large");
    return answer(502, "The API does not answer");
  }
}
