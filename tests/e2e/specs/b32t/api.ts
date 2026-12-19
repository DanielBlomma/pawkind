import { expect, type APIRequestContext, type Page } from "@playwright/test";

export const api = `http://127.0.0.1:${Number(process.env.E2E_PORT_BASE ?? 11000) + 1}`;
export const own = (slug: string, shelter = "selangor-stray-care") => `/shelters/${shelter}/campaigns/${slug}`;
export const moderation = (slug: string) => `/moderation/campaigns/${slug}`;

/** The session of the page as a Cookie header. */
export async function cookieOf(page: Page) {
  const token = (await page.context().cookies()).find((cookie) => cookie.name === "pawkind_session")?.value;
  expect(token).toBeTruthy();
  return { Cookie: `pawkind_session=${token}` };
}

/** The status, the text and the JSON of an API request. */
export async function call(request: APIRequestContext, path: string, headers?: object, data?: object) {
  const options = { method: data ? "POST" : "GET", headers: { ...headers }, data };
  const answer = await request.fetch(`${api}${path}`, options);
  const body = await answer.text();
  return { status: answer.status(), body, json: body ? JSON.parse(body) : null };
}

/** A new draft campaign of selangor-stray-care, made with the API. */
export async function newDraft(request: APIRequestContext, headers: object, careNeed: string, file: string) {
  const facts = { animal_name: "Comot", species: "cat", care_need: careNeed, target: 300, evidence: { name: file, type: "application/pdf" } };
  const made = await call(request, "/shelters/selangor-stray-care/campaigns", headers, { locale: "en", facts });
  expect(made.status).toBe(201);
  return made.json.id as string;
}

/** Starts the AI draft and waits for the worker (no key in e2e: a template draft). */
export async function draftDone(request: APIRequestContext, headers: object, slug: string) {
  expect((await call(request, `${own(slug)}/draft`, headers, {})).status).toBe(200);
  await expect.poll(async () => (await call(request, `${own(slug)}/provenance`, headers)).json[0]?.status).toBe("succeeded");
}
