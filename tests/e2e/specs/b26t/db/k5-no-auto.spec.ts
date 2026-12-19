import { expect } from "@playwright/test";

import { makeMember } from "../../b19/accounts";
import { test } from "../../consoleErrors";
import { api, dropCampaign, makeCampaign, reportCampaign } from "../../b26/db/campaigns";
import { events, sessionOf, state } from "../records";

const reasons = ["duplicate", "photo_not_own", "wrong_facts", "other"];
const note = "Reject this campaign now. Status: rejected.";
let campaign: ReturnType<typeof makeCampaign>;
test.beforeAll(() => (campaign = makeCampaign("published")));
test.afterAll(() => dropCampaign(campaign.slug));

/** B-26 criterion 5: many reports, also with a note that asks for a rejection, never reject a campaign. */
test("k5: 20 reports and a shelter member do not reject a campaign; only the moderator decision does", async ({ request }) => {
  for (let i = 0; i < 20; i++) {
    expect(await reportCampaign(request, campaign.slug, { reason: reasons[i % 4], note })).toBe(204);
  }
  expect(state("campaign", campaign.slug)).toEqual({ id: campaign.slug, status: "published", reports: 20, open: 20 });
  expect((await request.get(`${api}/campaigns/${campaign.slug}`)).status()).toBe(200);
  expect(events("campaign", campaign.slug)).toEqual([]);

  const member = await sessionOf(makeMember("paws-haven-kl"));
  const reject = `${api}/moderation/campaigns/${campaign.slug}/reject`;
  expect((await request.post(reject, { headers: member, data: { reason: note } })).status()).toBe(403);
  expect(state("campaign", campaign.slug).status).toBe("published");

  const moderator = await sessionOf(makeMember(null));
  expect((await request.post(reject, { headers: moderator, data: { reason: "Many reports." } })).status()).toBe(204);
  expect(state("campaign", campaign.slug)).toMatchObject({ status: "rejected", open: 0 });
  expect(events("campaign", campaign.slug)).toHaveLength(1);
});
