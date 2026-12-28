import { expect } from "@playwright/test";

import { texts } from "../../b19/login";
import { test } from "../../consoleErrors";
import { decision, historyLines, logInModerator } from "../moderator";
import { dropCampaign, makeCampaign } from "./campaigns";

const t = texts.en.Moderation;
let campaign: ReturnType<typeof makeCampaign>;
test.beforeAll(() => (campaign = makeCampaign("in_review")));
test.afterAll(() => dropCampaign(campaign.slug));

/** B-26 criteria 1 and 2: the moderator sees the evidence of a campaign in review and approves it (project "donations"). */
test("the moderator approves a campaign in review after the evidence", async ({ page }) => {
  const moderator = await logInModerator(page);
  const { item, approve } = decision(page, campaign.name);
  await expect(item).toContainText(t.type.campaign);
  for (const fact of ["Paws Haven KL", "Tompok · Cat", "Medical care", "RM 300", "Pays for an eye check.", "A vet letter (demo)"]) {
    await expect(item).toContainText(fact);
  }
  await expect(item.locator(".moderation-evidence .moderation-text")).toHaveText(/^application\/pdf, added .+: demo\/vet-letter\.pdf$/);
  await expect(approve).toBeEnabled();
  await approve.click();
  await expect(item).toHaveCount(0);
  await expect(page.getByRole("status")).toContainText(t.done.campaign.approve.replace("<n>{name}</n>", campaign.name));

  await page.getByRole("link", { name: t.historyLink.replace("{name}", campaign.name) }).click();
  await expect(page.locator("ol.moderation-history > li")).toHaveCount(1);
  const lines = (await historyLines(page)).map((dd) => dd.slice(1));
  expect(lines).toEqual([[moderator.email, t.actions.campaign.approve, t.noReason]]);
  await page.goto(`/en/campaigns/${campaign.slug}`);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(campaign.name);
});
