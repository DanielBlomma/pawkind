import { expect } from "@playwright/test";

import { messages } from "../campaignText";
import { test } from "../consoleErrors";
import { tabTo } from "../donate/journey/steps";

// B-96 criterion 1, Chapter 02: the links of the story panel open Milo's campaign and its donation page, with the
// keyboard only (finding of the buddy: a wrong link target gives no pixel difference).
for (const locale of ["en", "ms"] as const) {
  for (const width of [1280, 390]) {
    test(`/${locale} at ${width}: Read Milo's story and Donate to Milo open Milo's pages`, async ({ page }) => {
      const t = messages(locale);
      await page.setViewportSize({ width, height: 900 });
      await page.goto(`/${locale}`);
      const story = page.locator("#story");
      await tabTo(page, story.getByRole("link", { name: t.Discover.readStory, exact: true }));
      await page.keyboard.press("Enter");
      await expect(page).toHaveURL(`/${locale}/campaigns/milo-vaccines`);
      await expect(page.getByRole("heading", { level: 1 })).toHaveText(t.Discover.featuredTitle);
      await page.goBack();
      const donate = story.getByRole("link", { name: t.Campaign.donate.replace("{animal}", "Milo"), exact: true });
      await tabTo(page, donate);
      await page.keyboard.press("Enter");
      await expect(page).toHaveURL(`/${locale}/campaigns/milo-vaccines/donate`);
    });
  }
}
