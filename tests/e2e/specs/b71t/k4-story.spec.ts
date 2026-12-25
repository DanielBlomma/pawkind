import { expect } from "@playwright/test";

import { messages } from "../campaignText";
import { test } from "../consoleErrors";
import { labelGroups, labelText, locales, modelApp, widths } from "./model";
import { picture } from "./picture";

// K4 (B-71, changed by B-96): Discover has no featured campaign of the model. Chapter 02 is always Milo's demo story,
// also when the model labels campaigns, and it has no label. The labelled cards are in k4-label.spec.ts.
for (const locale of locales) {
  for (const width of widths) {
    test(`K4 /${locale} at ${width}: Chapter 02 stays Milo's story with no label`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      await labelGroups(locale);
      await page.goto(`${modelApp}/${locale}`);
      const chapter = page.locator("#story");
      await expect(chapter.getByRole("heading", { level: 3 })).toHaveText(messages(locale).Discover.featuredTitle);
      await expect(chapter.getByText(labelText(locale))).toHaveCount(0);
      await expect(chapter.locator('a[href$="/campaigns/milo-vaccines/donate"]')).toBeVisible();
      await chapter.getByRole("heading", { level: 3 }).scrollIntoViewIfNeeded();
      await picture(page, `k4-story-${locale}-${width}`);
    });
  }
}
