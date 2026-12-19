import { vi } from "vitest";

/** A stub of fetch that gives this answer of the API and records the requests. */
export function reply(status: number, body?: object) {
  const answer = () => new Response(body ? JSON.stringify(body) : null, { status });
  const fetchMock = vi.fn<(url: string, init?: RequestInit) => Promise<Response>>(async () => answer());
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}
