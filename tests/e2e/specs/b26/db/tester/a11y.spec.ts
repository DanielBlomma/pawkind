import { expect } from "@playwright/test";

import { locales, texts } from "../../../b19/login";
import { test } from "../../../consoleErrors";
import { decision, logInModerator } from "../../moderator";
import { fault } from "./records";
import { campaigns } from "./setup";
import { checked, tabTo } from "./steps";

const made = campaigns("in_review", "in_review");

/** B-26 en, ms: a keyboard rejection; errors, result and history pass axe in each theme. 90 s: a full run fills the queue. */
for (const [index, locale] of locales.entries()) {
  test(`${locale}: a keyboard rejection; the error states and the history pass axe`, async ({ page }) => {
    test.setTimeout(90_000);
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
    await expect(page.getByRole("status").getByText(m.done.campaign.reject.replace("{name}", name))).toBeFocused();
    await page.keyboard.press("Tab");
    await page.keyboard.press("Enter");
    await expect(page).toHaveURL(`/${locale}/moderation/campaigns/${slug}`);
    await expect(page.locator("ol.moderation-history > li")).toHaveCount(1);
    await checked(page);
  });
}
