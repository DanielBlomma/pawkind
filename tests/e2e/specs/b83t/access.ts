import { expect, type Page } from "@playwright/test";

import { call, campaignPath, cookieOf, shelterOf } from "../b22t/api";

/** The member of the page of shelter B cannot read the campaign idA of shelter A or its evidence in the API. */
export async function cannotRead(pageA: Page, idA: string, pageB: Page, idB: string) {
  const cookie = await cookieOf(pageB.context());
  const [shelterA, shelterB] = [await shelterOf(await cookieOf(pageA.context())), await shelterOf(cookie)];
  expect((await call(cookie, "/moderation/queue")).status).toBe(403);
  expect(await call(cookie, campaignPath(shelterA, idA))).toEqual({ status: 403, body: { detail: "No access to this shelter" } });
  expect(await call(cookie, campaignPath(shelterB, idA))).toEqual({ status: 404, body: { detail: "Campaign not found" } });
  expect((await call(cookie, campaignPath(shelterB))).body.map((c: { id: string }) => c.id)).toEqual([idB]);
  expect((await call(cookie, `/campaigns/${idA}`)).status).toBe(404);
}
