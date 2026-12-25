import { vi } from "vitest";

/**
 * A fetch stub of the browser for the forward routes (B-66): a data URL gives its bytes, a photo upload gives the photo
 * id (or the status of upload), and the place gives the status of place. calls keeps [method, url, body] of each call.
 */
export function browserFetch(upload = 201, place = 200) {
  const calls: [string, string, unknown][] = [];
  const fetchMock = vi.fn(async (url: string, init?: RequestInit) => {
    if (url.startsWith("data:")) return new Response(new Blob(["jpeg"], { type: "image/jpeg" }));
    calls.push([init?.method ?? "GET", url, init?.body]);
    if (url.endsWith("/photos")) return Response.json({ id: "p1", content_type: "image/jpeg" }, { status: upload });
    return new Response(null, { status: place });
  });
  vi.stubGlobal("fetch", fetchMock);
  return calls;
}
