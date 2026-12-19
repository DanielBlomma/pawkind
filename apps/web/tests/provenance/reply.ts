import { vi } from "vitest";

const account = { email: "a@x.org", shelter_name: null, shelter_reason: null };
export const member = { ...account, role: "shelter_member", shelter_id: "selangor-stray-care", shelter_status: "approved" };
export const moderator = { ...account, role: "moderator", shelter_id: null, shelter_status: null };

/** A fetch mock: /auth/me gives the account (401 for null), and the provenance gives status and body. */
export function reply(me: object | null, status: number, body: unknown) {
  const fetch = vi.fn(async (url: string) => {
    if (url.endsWith("/auth/me")) return me ? Response.json(me) : new Response("{}", { status: 401 });
    return Response.json(body, { status });
  });
  vi.stubGlobal("fetch", fetch);
  return fetch;
}
