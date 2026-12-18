import { expect } from "@playwright/test";

import { proof } from "../../b12t-proof";
import { test } from "../../consoleErrors";
import { apiCampaign, sen, shown } from "./api";
import { donate } from "./donate";
import { sponsorCard } from "./sponsor";
import { locales, texts } from "./texts";

// Criterion 1: after two donations in sequence, the sponsor page shows the sum and the "still needs" amount of the API.
// No other donation spec uses Lucky.
const lucky = "lucky-rescue";

for (const locale of locales) {
  test(`B-54 k1 /${locale}: after RM 37.50 and RM 12.25, the sponsor page shows the API amounts`, async ({ page, request }) => {
    const before = await apiCampaign(request, lucky);
    await donate(page, locale, before, "37.50");
    await donate(page, locale, before, "12.25");
    const after = await apiCampaign(request, lucky);
    expect(after.raised).toBe(sen(before.raised + 49.75));
    expect(after.target).toBe(before.target);

    // As a user: the header link from the receipt, then the same page in the other language.
    await page.getByRole("banner").getByRole("link", { name: texts[locale].forSponsors }).click();
    await expect(page).toHaveURL(`/${locale}/sponsors`);
    for (const shownIn of [locale, locale === "en" ? "ms" : "en"] as const) {
      if (shownIn !== locale) await page.goto(`/${shownIn}/sponsors`);
      const card = sponsorCard(page, after.name[shownIn]);
      const want = shown(shownIn, after);
      await expect(card.locator(".campaign-progress-text")).toHaveText(want.progress);
      await expect(card.getByText(want.needs, { exact: true })).toBeVisible();
      if (shownIn === locale) await proof(page, locale === "en" ? "k1" : "k1-ms");
    }
  });
}
