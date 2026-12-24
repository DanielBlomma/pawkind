import { execFileSync } from "node:child_process";

import { expect, request, type APIRequestContext, type Page } from "@playwright/test";

import { makeMember } from "../../b19/accounts";
import { api, logInAs, signUpShelter } from "../../axeStates/users";

const apiDir = new URL("../../../../../services/api", import.meta.url).pathname;
const script = new URL("./shelters.py", import.meta.url).pathname;

/** Removes a test shelter and each record of it (shelters.py). */
export function dropShelter(slug: string) {
  execFileSync("uv", ["run", "python", script, slug], { cwd: apiDir, stdio: "pipe" });
}

/** A new shelter that waits for review. Its request context stays logged in for the setup of the test. */
export async function newShelter() {
  const session = await request.newContext();
  return { session, ...(await signUpShelter(session)) };
}

/** A request context of a new moderator account. */
export async function moderatorSession() {
  const session = await request.newContext();
  await logInAs(session, makeMember(null), "moderator");
  return session;
}

/** A POST to the API that must succeed. It gives the JSON of the answer, or null without a body. */
export async function post(session: APIRequestContext, path: string, data?: object) {
  const answer = await session.post(`${api}${path}`, { data });
  expect(answer.ok(), `${path}: ${answer.status()}`).toBe(true);
  const body = await answer.text();
  return body ? JSON.parse(body) : null;
}

/** Opens a path of the app in the locale of the page, and waits for the hydration. */
export async function openPath(page: Page, path: string) {
  const locale = new URL(page.url()).pathname.split("/")[1];
  await page.goto(`/${locale}${path}`);
  await page.waitForLoadState("networkidle");
}
