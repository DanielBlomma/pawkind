import { expect, type APIRequestContext } from "@playwright/test";

import { api } from "../b75/shelter";

/** The raised amount of the target of a campaign, from the API and not from the page. */
export async function ratioOf(request: APIRequestContext, id: string) {
  const answer = await request.get(`${api}/campaigns/${id}`);
  expect(answer.status()).toBe(200);
  const { raised, target } = (await answer.json()) as { raised: number; target: number };
  return raised / target;
}
