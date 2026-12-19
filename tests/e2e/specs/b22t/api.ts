import type { BrowserContext } from "@playwright/test";

const apiURL = `http://127.0.0.1:${Number(process.env.E2E_PORT_BASE ?? 11000) + 1}`;

/** The session cookie of the browser context, as a Cookie header, or "" without a session. */
export async function cookieOf(context: BrowserContext) {
  const found = (await context.cookies()).find(({ name }) => name === "pawkind_session");
  return found ? `pawkind_session=${found.value}` : "";
}

/** A call to the API with this Cookie header (none for ""). Gives the status and the JSON body. */
export async function call(cookie: string, path: string, body?: unknown) {
  const headers: Record<string, string> = { "Content-Type": "application/json" };
  if (cookie) headers.Cookie = cookie;
  const init = body === undefined ? { headers } : { method: "POST", headers, body: JSON.stringify(body) };
  const response = await fetch(`${apiURL}${path}`, init);
  return { status: response.status, body: await response.json() };
}

/** The shelter id of the session (GET /auth/me). */
export async function shelterOf(cookie: string): Promise<string> {
  return (await call(cookie, "/auth/me")).body.shelter_id;
}

export const campaignPath = (shelter: string, id = "", end = "") =>
  `/shelters/${shelter}/campaigns${id ? `/${id}` : ""}${end}`;
