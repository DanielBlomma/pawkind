import { expect } from "@playwright/test";

import { locales, texts } from "../../b19/login";
import { test } from "../../consoleErrors";
import { decision, logInModerator } from "../../b26/moderator";
import { fault } from "../records";
import { campaigns } from "../setup";
import { checked, tabTo } from "../steps";

const made = campaigns("in_review", "in_review");

/** B-26 in en and ms: a rejection with the keyboard only; the errors, the result and the history pass axe in each theme. */
for (const [index, locale] of locales.entries()) {
  test(`${locale}: a keyboard rejection; the error states and the history pass axe`, async ({ page }) => {
    const m = texts[locale].Moderation;
    const { slug, name: en } = made[index];
    const name = locale === "ms" ? `${en} (ms)` : en;
    await logInModerator(page, locale);
    const item = decision(page, name, locale);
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
    const done = m.done.campaign.reject.replace("{name}", name);
    await expect(page.getByRole("status").getByText(done)).toBeFocused();
    await page.keyboard.press("Tab");
    await page.keyboard.press("Enter");
    await expect(page).toHaveURL(`/${locale}/moderation/campaigns/${slug}`);
    await expect(page.locator("ol.moderation-history > li")).toHaveCount(1);
    await checked(page);
  });
}
