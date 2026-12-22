import { vi } from "vitest";

/** A cookie jar: a cookie that a server action keeps goes with its next request. */
export const jar = (() => {
  const values = new Map<string, string>();
  const get = (name: string) => (values.has(name) ? { value: values.get(name) } : undefined);
  return { values, get, set: (name: string, value: string) => values.set(name, value) };
})();
export const nextHeaders = { cookies: async () => jar, headers: async () => new Headers() };

const cookie = "pawkind_session=tok-1; HttpOnly; Max-Age=43200; Path=/";

/** The API answers each path; it records the method, the path, the body and the Cookie header. */
export function api(statuses: Record<string, number>) {
  const calls: unknown[][] = [];
  vi.stubGlobal("fetch", async (url: string, init: RequestInit) => {
    const path = url.replace("http://api.test", "");
    const body = init.body ? JSON.parse(String(init.body)) : null;
    calls.push([init.method, path, body, new Headers(init.headers).get("Cookie")]);
    const headers = path === "/auth/donor-signup" ? { "Set-Cookie": cookie } : undefined;
    return new Response(null, { status: statuses[path] ?? 204, headers });
  });
  return calls;
}

