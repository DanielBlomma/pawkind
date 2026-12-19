import { expect, type Page } from "@playwright/test";

import { texts } from "../../b19/login";
import { test } from "../../consoleErrors";
import { dropCampaign, makeCampaign } from "../../b26/db/campaigns";
import { decision, logInModerator } from "../../b26/moderator";
import { reportForm } from "../../b26/report";
import { state } from "../records";
import { snap } from "../shots";

const { Report: r, Moderation: m } = texts.ms;
const note = "Kucing yang sama ada dalam kempen lain.";
let campaign: ReturnType<typeof makeCampaign>;
test.beforeAll(() => (campaign = makeCampaign("published")));
test.afterAll(() => dropCampaign(campaign.slug));

/** Tab until the element has the focus, as a keyboard user does. */
async function tabTo(page: Page, target: ReturnType<Page["locator"]>) {
  for (let i = 0; i < 80 && !(await target.evaluate((e) => e === document.activeElement)); i++) await page.keyboard.press("Tab");
  await expect(target).toBeFocused();
}

/** B-26 criterion 3: a visitor without login reports a campaign with the keyboard only (ms); the report goes to the queue. */
test("k3: a visitor reports a campaign with the keyboard, and the moderator sees it in the queue", async ({ page }) => {
  await page.goto(`/ms/campaigns/${campaign.slug}`);
  const form = reportForm(page, "ms");
  await tabTo(page, form.summary);
  await page.keyboard.press("Enter");
  await expect(form.send).toBeEnabled();
  await page.keyboard.press("Tab");
  await expect(form.reason(m.reasons.duplicate)).toBeFocused();
  await page.keyboard.press("Space");
  await expect(form.reason(m.reasons.duplicate)).toBeChecked();
  await page.keyboard.press("Tab");
  await expect(form.note).toBeFocused();
  await page.keyboard.type(note);
  await page.keyboard.press("Tab");
  await expect(form.send).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(form.status).toHaveText(r.done);
  await expect(form.status).toBeFocused();
  await snap(page, "k3-sent");
  expect(state("campaign", campaign.slug)).toMatchObject({ status: "published", reports: 1, open: 1 });

  await logInModerator(page, "ms");
  const { item } = decision(page, `${campaign.name} (ms)`, "ms");
  await expect(item).toContainText(m.type.reported);
  await expect(item).toContainText(m.reportsTitle.replace("{count}", "1"));
  await expect(item.locator(".moderation-reports li p").first()).toContainText(m.reasons.duplicate);
  await expect(item.locator(".moderation-reports .moderation-text")).toHaveText([note]);
  await item.scrollIntoViewIfNeeded();
  await snap(page, "k3");
});
