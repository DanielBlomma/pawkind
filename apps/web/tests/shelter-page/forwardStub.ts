import { vi } from "vitest";

/** A stub of the global fetch that gives this answer or throws this error, and records the calls. */
export function stub(response: Response | Error) {
  const fetchMock = vi.fn(async (url: string, init?: RequestInit) => {
    void url;
    void init;
    if (response instanceof Error) throw response;
    return response;
  });
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}

export const answer = (headers: Record<string, string>) => new Response("photo", { status: 200, headers });
