import { expect } from "@playwright/test";

import { texts } from "../../b19/login";
import { test } from "../../consoleErrors";
import { decision, logInModerator } from "../moderator";
import { openReport } from "../report";
import { api, dropCampaign, makeCampaign } from "./campaigns";

const { Report: t, Moderation: m } = texts.en;
const note = "The same cat is in another campaign.";
let campaign: ReturnType<typeof makeCampaign>;
test.beforeAll(() => (campaign = makeCampaign("published")));
test.afterAll(() => dropCampaign(campaign.slug));

/** B-26 criterion 3: a user without login reports a campaign, and the report goes to the review queue (project "donations"). */
test("a user reports a campaign; the page and the status do not change", async ({ page, request }) => {
  await page.goto(`/en/campaigns/${campaign.slug}`);
  const before = await page.getByRole("main").innerText();
  const form = await openReport(page);
  await form.reason(m.reasons.duplicate).check();
  await form.note.fill(note);
  await form.send.click();
  await expect(form.status).toHaveText(t.done);
  await expect(form.send).toHaveCount(0);
  expect((await request.get(`${api}/campaigns/${campaign.slug}`)).status()).toBe(200);
  await page.reload();
  expect(await page.getByRole("main").innerText()).toBe(before);

  await logInModerator(page);
  const { item } = decision(page, campaign.name);
  await expect(item).toContainText(m.type.reported);
  await expect(item.locator(".moderation-reports li p").first()).toContainText(m.reasons.duplicate);
  await expect(item.locator(".moderation-reports .moderation-text")).toHaveText([note]);
});
