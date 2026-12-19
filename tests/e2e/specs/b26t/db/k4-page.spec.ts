import { expect, type Page } from "@playwright/test";

import { makeMember } from "../../b19/accounts";
import { logIn, texts } from "../../b19/login";
import { test } from "../../consoleErrors";
import { dropCampaign, makeCampaign } from "../../b26/db/campaigns";
import { snap } from "../shots";

const t = texts.en.Moderation;
let campaign: ReturnType<typeof makeCampaign>;
test.beforeAll(() => (campaign = makeCampaign("in_review")));
test.afterAll(() => dropCampaign(campaign.slug));

/** The queue page and the two history pages show the text, and no queue data, no button and no reason field. */
async function noQueue(page: Page, text: string) {
  for (const path of ["/en/moderation", "/en/moderation/shelters/paws-haven-kl", `/en/moderation/campaigns/${campaign.slug}`]) {
    await page.goto(path);
    const main = page.getByRole("main");
    await expect(main.getByText(text)).toBeVisible();
    await expect(main).not.toContainText(campaign.name);
    await expect(main.locator("h2, h3, textarea, ol, .moderation-item")).toHaveCount(0);
    await expect(main.getByRole("button", { name: /^(Approve|Reject)$/ })).toHaveCount(0);
  }
}

/** B-26 criterion 4: a visitor without login and a shelter member cannot open the queue or a history page. */
test("k4: a visitor and a shelter member see no queue data on the moderator pages", async ({ page }) => {
  await noQueue(page, t.loginNeeded);
  await page.goto("/en/moderation");
  await snap(page, "k4-visitor");
  await logIn(page, makeMember("paws-haven-kl"));
  await noQueue(page, t.notModerator);
  await page.goto("/en/moderation");
  await snap(page, "k4");
});
