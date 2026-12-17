import { expect } from "@playwright/test";

import { campaignViews } from "../../../../apps/web/lib/campaigns";
import { fill, messages } from "../campaignText";
import { test } from "../consoleErrors";
import { altText, headings, locales } from "./steps";

// K2: one h1, a logical heading sequence and a meaningful alt text.
for (const locale of locales) {
  test(`K2 /${locale} each campaign page has one h1, no skipped heading level and a meaningful alt text`, async ({ page }) => {
    const t = messages(locale).Campaign;
    for (const view of campaignViews) {
      const { campaign, animal } = view;
      await page.goto(`/${locale}/campaigns/${campaign.id}`);
      const list = await headings(page);
      expect(list.filter(([level]) => level === 1), campaign.id).toEqual([[1, campaign.name[locale]]]);
      for (let i = 1; i < list.length; i++) expect(list[i][0], `${campaign.id} ${list[i][1]}`).toBeLessThanOrEqual(list[i - 1][0] + 1);
      const main = page.getByRole("main");
      await expect(main.getByRole("heading").first()).toHaveText(campaign.name[locale]);
      const storyTitle = fill(t.storyTitle, { animal: animal.name });
      const titles = [t.purposeTitle, t.verificationTitle, storyTitle, t.shelterTitle, t.updatesTitle];
      await expect(main.getByRole("heading", { level: 2 })).toHaveText(titles);
      // The one image has a name that says what it shows and that it is not a photo of this animal.
      const image = main.getByRole("img");
      await expect(image).toHaveCount(1);
      await expect(image).toHaveAccessibleName(altText(locale, view));
      await expect(image).toHaveAccessibleName(new RegExp(animal.name));
      expect(await image.evaluate((element: HTMLImageElement) => element.complete && element.naturalWidth > 0), campaign.id).toBe(true);
    }
  });
}
