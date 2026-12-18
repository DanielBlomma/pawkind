import { expect, type APIRequestContext } from "@playwright/test";

import { makeMember } from "../b19/accounts";
import { newShelter } from "../b62/signup";

export const api = `http://127.0.0.1:${Number(process.env.E2E_PORT_BASE ?? 11000) + 1}`;

/** The session cookie of an API answer, as a header for the next requests. */
function sessionOf(setCookie: string | undefined) {
  const token = /pawkind_session=([^;]+)/.exec(setCookie ?? "")?.[1];
  expect(token).toBeTruthy();
  return { Cookie: `pawkind_session=${token}` };
}

/** POST /auth/signup of a new shelter: its id and its session. */
export async function signUp(request: APIRequestContext) {
  const s = newShelter();
  const data = { shelter_name: s.name, email: s.email, password: s.password };
  const answer = await request.post(`${api}/auth/signup`, { data });
  expect(answer.status()).toBe(201);
  const me = await answer.json();
  expect(me.shelter_status).toBe("waiting_for_review");
  return { id: me.shelter_id as string, email: s.email, headers: sessionOf(answer.headers()["set-cookie"]) };
}

/** A new member of a seed shelter, logged in with POST /auth/login. */
export async function member(request: APIRequestContext, shelter: string) {
  const answer = await request.post(`${api}/auth/login`, { data: makeMember(shelter) });
  expect(answer.status()).toBe(200);
  return sessionOf(answer.headers()["set-cookie"]);
}

/** The status and the body of an answer. */
export async function call(request: APIRequestContext, method: "GET" | "POST", path: string, headers?: object) {
  const answer = await request.fetch(`${api}${path}`, { method, headers: { ...headers } });
  return [answer.status(), (await answer.text()) || null];
}
