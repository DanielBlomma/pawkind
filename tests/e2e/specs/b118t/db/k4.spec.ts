import { expect } from "@playwright/test";

import { locales, texts } from "../../b19/login";
import { dropCampaign, makeCampaign } from "../../b26/db/campaigns";
import { decision, logInModerator } from "../../b26/moderator";
import { test } from "../../consoleErrors";
import { names, widths } from "../demo";
import { shot } from "../shots";

/** B-118 criterion 4 (true before B-118): the moderator logs in, and the real queue opens with a real item. */
for (const locale of locales) {
  test(`k4 ${locale}: the moderator logs in and the real queue opens`, async ({ page }) => {
    const campaign = makeCampaign("in_review");
    try {
      await logInModerator(page, locale);
      for (const width of widths) {
        await page.setViewportSize({ width, height: 900 });
        await expect(page.getByRole("main").getByText(texts[locale].Moderation.intro)).toBeVisible();
        // campaigns.py gives the ms name the end " (ms)".
        const item = decision(page, locale === "ms" ? `${campaign.name} (ms)` : campaign.name, locale);
        await expect(item.approve).toBeEnabled();
        await expect(item.reject).toBeEnabled();
        await expect(page.locator("main .demo-label")).toHaveCount(0);
        for (const name of names(locale)) await expect(page.getByText(name)).toHaveCount(0);
        await item.item.scrollIntoViewIfNeeded();
        await shot(page, "k4", locale);
      }
    } finally {
      dropCampaign(campaign.slug);
    }
  });
}
