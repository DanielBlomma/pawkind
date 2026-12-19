import { expect } from "@playwright/test";

import { texts } from "../../b19/login";
import { test } from "../../consoleErrors";
import { decision, logInModerator } from "../../b26/moderator";
import { fault } from "../records";
import { campaigns } from "../setup";
import { checked, tabTo } from "../steps";

const m = texts.ms.Moderation;
const made = campaigns("in_review");

/** B-26 in ms: a rejection with the keyboard only; the errors, the result and the history pass axe in each theme. */
test("ms: the moderator rejects with the keyboard only; the error states and the history pass axe", async ({ page }) => {
  const [{ slug, name }] = made;
  await logInModerator(page, "ms");
  const item = decision(page, `${name} (ms)`, "ms");
  await expect(item.reject).toBeEnabled();
  await tabTo(page, item.reject);
  await page.keyboard.press("Enter");
  await expect(item.item.getByRole("alert")).toHaveText(m.reasonEmpty);
  await expect(item.reason).toBeFocused();
  await checked(page);

  fault("campaign", slug, true);
  await page.keyboard.type("Surat doktor haiwan tiada tarikh.");
  await tabTo(page, item.reject);
  await page.keyboard.press("Enter");
  await expect(item.item.getByRole("alert")).toHaveText(m.errors.unavailable);
  await checked(page);
  fault("campaign", slug, false);

  await tabTo(page, item.reject);
  await page.keyboard.press("Enter");
  await expect(item.item).toHaveCount(0);
  const done = m.done.campaign.reject.replace("{name}", `${name} (ms)`);
  await expect(page.getByRole("status").getByText(done)).toBeFocused();
  await page.keyboard.press("Tab");
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(`/ms/moderation/campaigns/${slug}`);
  await expect(page.locator("ol.moderation-history > li")).toHaveCount(1);
  await checked(page);
});
