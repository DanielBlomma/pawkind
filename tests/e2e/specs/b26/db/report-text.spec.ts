import { expect } from "@playwright/test";

import { texts } from "../../b19/login";
import { test } from "../../consoleErrors";
import { decision, logInModerator } from "../moderator";
import { dropCampaign, makeCampaign, reportCampaign } from "./campaigns";

const t = texts.en.Moderation;
const note = "<b>bold</b> <script>document.title='x'</script>";
let campaign: ReturnType<typeof makeCampaign>;
test.beforeAll(() => (campaign = makeCampaign("published")));
test.afterAll(() => dropCampaign(campaign.slug));

/** B-26: a reported campaign shows each report reason and note, and the note only as plain text (#2135, project "donations"). */
test("the queue shows the reason and the note of a report as plain text", async ({ page, request }) => {
  expect(await reportCampaign(request, campaign.slug, { reason: "photo_not_own", note })).toBe(204);
  await logInModerator(page);
  const { item } = decision(page, campaign.name);
  await expect(item).toContainText(t.type.reported);
  await expect(item).toContainText(t.reportsTitle.replace("{count}", "1"));
  const reports = item.locator(".moderation-reports li");
  await expect(reports.locator("p").first()).toContainText(t.reasons.photo_not_own);
  await expect(reports.locator(".moderation-text")).toHaveText([note]);
  await expect(item.locator("b, script")).toHaveCount(0);
  await expect(page).not.toHaveTitle("x");
});
