import { vi } from "vitest";

/** A stub of fetch that answers with this status and Set-Cookie header, and records the requests. */
export function answer(status: number, setCookie?: string) {
  const headers = new Headers(setCookie ? { "Set-Cookie": setCookie } : {});
  const fetchMock = vi.fn(async (url: string, init?: RequestInit) => {
    void [url, init];
    return new Response("{}", { status, headers });
  });
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}
