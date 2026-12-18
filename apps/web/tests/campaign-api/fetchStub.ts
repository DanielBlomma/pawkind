import { vi } from "vitest";

/** A stub of the global fetch that answers with this status and JSON, and records the URLs. */
export function stubFetch(status: number, body: unknown = {}) {
  const fetchMock = vi.fn(async (url: string, init?: RequestInit) => {
    void url;
    void init;
    return new Response(JSON.stringify(body), { status });
  });
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}
