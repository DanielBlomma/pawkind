import { expect } from "@playwright/test";

import { makeMember } from "../../b19/accounts";
import { call, campaignPath, cookieOf, shelterOf } from "../../b22t/api";
import { sql } from "../../b28/db";
import { sessionOf } from "../../b26/db/tester/records";
import { test } from "./fixture";
import { jobCount } from "./job";
import { threeCampaigns } from "./publish";

const notPublished = { detail: "Only a published campaign has a Share kit" };
const kit = (shelter: string, id: string) => campaignPath(shelter, id, "/share-kit");

// B-139 K5 and access (tester), API without a screen: a Draft or a campaign in review gives 409 and adds no job. Only a
// member of the shelter gets the kit: no login gives 401, and a member of another shelter gets 403.
test("k5 api: 409 for a Draft and a campaign in review, 401 and 403 outside the shelter", async ({ page, moderator }) => {
  test.setTimeout(180_000);
  const { live, review, draft } = await threeCampaigns(page, moderator);
  const cookie = await cookieOf(page.context());
  const shelter = await shelterOf(cookie);
  for (const id of [draft, review]) {
    expect(await call(cookie, kit(shelter, id))).toEqual({ status: 409, body: notPublished });
    expect(jobCount(id)).toEqual([[0]]);
  }
  for (const id of ["tompok-skin-treatment", "gebu-dental-care"]) {
    expect(await call("", kit("paws-haven-kl", id))).toEqual({ status: 409, body: notPublished });
  }
  expect((await call(cookie, kit(shelter, live))).status).toBe(200);
  expect(await call("", kit(shelter, live))).toEqual({ status: 401, body: { detail: "Login required" } });
  const other = makeMember("selangor-stray-care");
  try {
    const answer = await call((await sessionOf(other)).Cookie, kit(shelter, live));
    expect(answer).toEqual({ status: 403, body: { detail: "No access to this shelter" } });
  } finally {
    sql("DELETE FROM members WHERE email = :email", { email: other.email });
  }
});
