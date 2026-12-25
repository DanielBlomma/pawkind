import { expect, type APIRequestContext, type Page } from "@playwright/test";

import { call, campaignPath, cookieOf, shelterOf } from "../../b22t/api";

/** Everyone gets the photo of a public campaign at its address. Else the answer is 404 and not an image. */
export async function expectPhoto(everyone: APIRequestContext, member: Page, id: string, open: boolean) {
  const cookie = await cookieOf(member.context());
  const [photo] = (await call(cookie, campaignPath(await shelterOf(cookie), id, "/photos"))).body;
  const answer = await everyone.get(`/api/campaigns/${id}/photos/${photo.id}`);
  expect(answer.status()).toBe(open ? 200 : 404);
  expect(answer.headers()["content-type"].startsWith("image/")).toBe(open);
}
