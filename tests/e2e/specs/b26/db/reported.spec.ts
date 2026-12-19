import { expect } from "@playwright/test";

import { texts } from "../../b19/login";
import { test } from "../../consoleErrors";
import { decision, historyLines, logInModerator } from "../moderator";
import { api, dropCampaign, makeCampaign, reportCampaign } from "./campaigns";

const t = texts.en.Moderation;
const why = "The photo is from a stock site.";
let campaign: ReturnType<typeof makeCampaign>;
test.beforeAll(() => (campaign = makeCampaign("published")));
test.afterAll(() => dropCampaign(campaign.slug));

/** B-26: approve keeps a reported campaign, reject removes it, and the history is newest first (project "donations"). */
test("the moderator keeps, then removes a reported campaign", async ({ page, request }) => {
  const report = () => reportCampaign(request, campaign.slug, { reason: "duplicate" });
  expect(await report()).toBe(204);
  const moderator = await logInModerator(page);
  const { item, approve, reason, reject } = decision(page, campaign.name);
  await expect(item.locator(".moderation-reports .moderation-text")).toHaveText([t.noNote]);
  await approve.click();
  await expect(item).toHaveCount(0);
  expect((await request.get(`${api}/campaigns/${campaign.slug}`)).status()).toBe(200);

  expect(await report()).toBe(204);
  await page.reload();
  await reason.fill(why);
  await reject.click();
  await expect(item).toHaveCount(0);
  expect((await request.get(`${api}/campaigns/${campaign.slug}`)).status()).toBe(404);

  await page.goto(`/en/moderation/campaigns/${campaign.slug}`);
  await expect(page.locator("ol.moderation-history > li")).toHaveCount(2);
  const lines = (await historyLines(page)).map((dd) => dd.slice(1));
  const { reject: rejected, approve: approved } = t.actions.campaign;
  expect(lines).toEqual([[moderator.email, rejected, why], [moderator.email, approved, t.noReason]]);
});
