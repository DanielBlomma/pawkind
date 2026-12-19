import { expect } from "@playwright/test";

import { test } from "../../consoleErrors";
import { decision, logInModerator } from "../moderator";
import { dropCampaign, makeCampaign, reportCampaign } from "./campaigns";
import { expectOnPublicPages, storeSponsorship } from "./publicPages";

let campaign: ReturnType<typeof makeCampaign>;
test.beforeAll(() => (campaign = makeCampaign("published")));
test.afterAll(() => dropCampaign(campaign.slug));
test.use({ document404: true });

/** B-26: a rejected campaign does not show in Discover, on its campaign page or on the sponsor pages (project "donations"). */
test("a rejected campaign leaves all public pages", async ({ page, request }) => {
  await page.goto("/en");
  await storeSponsorship(page, campaign.slug);
  await expectOnPublicPages(page, campaign, true);
  expect(await reportCampaign(request, campaign.slug, { reason: "photo_not_own" })).toBe(204);
  await logInModerator(page);
  const { item, reason, reject } = decision(page, campaign.name);
  await reason.fill("The photo is not the shelter's own photo.");
  await reject.click();
  await expect(item).toHaveCount(0);
  await expectOnPublicPages(page, campaign, false);
});
