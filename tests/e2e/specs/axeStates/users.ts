import { expect, type APIRequestContext, type Page } from "@playwright/test";

import { makeMember, type Account } from "../b19/accounts";
import { newShelter } from "../b62/signup";

export const api = `http://127.0.0.1:${Number(process.env.E2E_PORT_BASE ?? 11000) + 1}`;
type Role = "shelter_member" | "moderator" | "donor";

/** A login with the API. With page.request, the browser then sends the session cookie to the web app too. */
export async function logInAs(request: APIRequestContext, account: Account, role: Role) {
  const data = { email: account.email, password: account.password };
  const answer = await request.post(`${api}/auth/login`, { data });
  expect(answer.status()).toBe(200);
  expect((await answer.json()).role).toBe(role);
}

/** A new shelter that waits for review, logged in with this request context. It gives the account and the shelter id. */
export async function signUpShelter(request: APIRequestContext) {
  const shelter = newShelter();
  const data = { shelter_name: shelter.name, email: shelter.email, password: shelter.password };
  const answer = await request.post(`${api}/auth/signup`, { data });
  expect(answer.status()).toBe(201);
  const me = await answer.json();
  expect(me.shelter_status).toBe("waiting_for_review");
  return { ...shelter, id: me.shelter_id as string };
}

/** Each test logs in with a new member of this seed shelter. */
export const memberOf = (shelter: string) => (page: Page) => logInAs(page.request, makeMember(shelter), "shelter_member");

/** Each test logs in with a new moderator account. */
export const moderator = (page: Page) => logInAs(page.request, makeMember(null), "moderator");
