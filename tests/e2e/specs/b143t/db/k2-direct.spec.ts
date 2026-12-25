import { expect } from "@playwright/test";

import { test } from "../../b139t/db/fixture";
import { fourCampaigns } from "./four";

// B-143 K2 (tester): the images read GET /api/campaigns/{id} of the web app. It gives the facts of a published campaign
// only. A Draft, a campaign in review, a rejected or an unknown campaign gives 404 with no fact of it, also to its member.
test("k2 direct: the address of the image facts gives only a published campaign", async ({ page, request, moderator }) => {
  test.setTimeout(240_000);
  const { live, review, draft, rejected } = await fourCampaigns(page, moderator);
  const facts = await request.get(`/api/campaigns/${live}`);
  expect(facts.status()).toBe(200);
  expect(facts.headers()["cache-control"]).toBe("no-store");
  expect((await facts.json()).animal.name).toBe("Luna");
  for (const id of [review, draft, rejected, "tompok-skin-treatment", "gebu-dental-care", "no-such-campaign", "%2e%2e", "a%2Fb"]) {
    for (const caller of [request, page.request]) {
      const answer = await caller.get(`/api/campaigns/${id}`);
      expect(answer.status(), id).toBe(404);
      expect(await answer.text(), id).not.toMatch(/Luna|Tompok|Gebu|target|photos/);
    }
  }
});
