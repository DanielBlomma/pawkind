import { expect, type Locator } from "@playwright/test";

import { saveNewCampaigns, draftId } from "../b13-seed";
import { locales } from "../b12t";
import { test } from "../consoleErrors";

/** The drawn look of a text: the font, its size and the space around it. */
const lookOf = (text: Locator) =>
  text.evaluate((element) => {
    const { fontFamily, fontSize, fontWeight, letterSpacing, lineHeight, color, marginTop, marginBottom } = getComputedStyle(element);
    return { fontFamily, fontSize, fontWeight, letterSpacing, lineHeight, color, marginTop, marginBottom };
  });

for (const width of [1280, 390]) {
  for (const locale of locales) {
    // The preview is what donors see, so its headings and texts look as on the campaign page. On a wide screen only the
    // title is smaller, because the preview column is narrow.
    test(`${locale} ${width}: the preview has the look of the campaign page`, async ({ page }) => {
      await saveNewCampaigns(page);
      await page.setViewportSize({ width, height: 900 });
      await page.goto(`/${locale}/campaigns/milo-vaccines`);
      const donor = page.locator("main .pk-card:has(> .campaign-money)");
      const looks = async (card: Locator, heading: string) =>
        Promise.all([card.locator(heading).first(), card.locator(heading).nth(1), card.locator(".campaign-text").first()].map(lookOf));
      const expected = await looks(donor, "h2");
      const title = await lookOf(page.locator("main h1"));
      await page.goto(`/${locale}/shelters/drafts/${draftId}`);
      const preview = page.locator(".draft-preview");
      expect(await looks(preview.locator(".pk-card").last(), "h3")).toEqual(expected);
      if (width === 390) expect(await lookOf(preview.locator("h2"))).toEqual({ ...title, marginTop: expect.any(String) });
    });
  }
}
