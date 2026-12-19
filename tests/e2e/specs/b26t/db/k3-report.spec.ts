import { expect } from "@playwright/test";

import { texts } from "../../b19/login";
import { test } from "../../consoleErrors";
import { decision, logInModerator } from "../../b26/moderator";
import { reportForm } from "../../b26/report";
import { tabTo } from "../steps";
import { state } from "../records";
import { campaigns } from "../setup";
import { snap } from "../shots";

const { Report: r, Moderation: m } = texts.ms;
const note = "Kucing yang sama ada dalam kempen lain.";
const made = campaigns("published");

/** B-26 criterion 3: a visitor reports a campaign with the keyboard only (ms); the report goes to the queue. */
test("k3: a keyboard report goes to the queue", async ({ page }) => {
  const [campaign] = made;
  await page.goto(`/ms/campaigns/${campaign.slug}`);
  const form = reportForm(page, "ms");
  await tabTo(page, form.summary);
  await page.keyboard.press("Enter");
  await expect(form.send).toBeEnabled();
  await tabTo(page, form.reason(m.reasons.duplicate));
  await page.keyboard.press("Space");
  await expect(form.reason(m.reasons.duplicate)).toBeChecked();
  await tabTo(page, form.note);
  await page.keyboard.type(note);
  await tabTo(page, form.send);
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
