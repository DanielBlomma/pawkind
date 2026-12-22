import { randomUUID } from "node:crypto";

import { request as requests, type APIRequestContext } from "@playwright/test";

import { api } from "../../b26/db/campaigns";

/** A documentation address (RFC 5737), not a real visitor. */
export const IP = "203.0.113.77";
export const SCRIPT_UA = "python-requests/2.32.3";
/** The slugs of the public campaigns of the API. */
export async function slugs(request: APIRequestContext): Promise<string[]> {
  const list: { id: string }[] = await (await request.get(`${api}/campaigns`)).json();
  return list.map((c) => c.id);
}

/**
 * A scripted bot: it posts clicks to the public web route /api/events, on the first 8 campaigns in turn, with `gap` ms
 * between two clicks. The request context gives the user agent and the IP address. Gives the session id.
 */
export async function bot(request: APIRequestContext, clicks: number, gap: number, session = randomUUID()) {
  const all = (await slugs(request)).slice(0, 8);
  for (let i = 0; i < clicks; i++) {
    const data = { kind: "click", campaignId: all[i % all.length], session };
    if ((await request.post("/api/events", { data })).status() !== 204) throw new Error("No 204");
    if (gap) await new Promise((done) => setTimeout(done, gap));
  }
  return session;
}

/** A request context of a script: its user agent and the documentation IP address. */
export const script = (baseURL: string, userAgent = SCRIPT_UA) =>
  requests.newContext({ baseURL, userAgent, extraHTTPHeaders: { "x-forwarded-for": IP } });

/** The label of a session in the queue: the first 8 hex digits. */
export const label = (session: string) => session.replaceAll("-", "").slice(0, 8);
