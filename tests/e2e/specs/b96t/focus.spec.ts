import { expect } from "@playwright/test";

import { apiURL } from "../b20t/api";
import { test } from "../consoleErrors";
import { expectGoodRing } from "./cut";
import { stops } from "./stops";

// B-96 criterion 4: with Tab, the focus goes to each control of main on Discover in the reading order, with no skip,
// and each focus ring is opaque, 2 px or more, 3:1 against the background, and not cut. Then See all moves the focus to the link of card 5.
for (const locale of ["en", "ms"] as const) {
  for (const width of [1280, 390]) {
    test(`/${locale} at ${width}: the Tab order and the focus rings of Discover`, async ({ page, request }) => {
      const names = ((await (await request.get(`${apiURL}/campaigns`)).json()) as { name: Record<string, string> }[]).map(
        (campaign) => campaign.name[locale],
      );
      await page.setViewportSize({ width, height: 900 });
      await page.goto(`/${locale}`);
      await expect(page.locator(".browse-chips button").first()).toBeEnabled();
      const map = { dots: await page.locator(".map-dot").count(), rows: await page.locator(".map-row").count() };
      const expected = stops(page, locale, names.slice(0, 4), map);
      const inMain = () => page.evaluate(() => Boolean(document.activeElement?.closest("main")));
      for (let i = 0; i < 40 && !(await inMain()); i++) await page.keyboard.press("Tab");
      for (const [i, stop] of expected.entries()) {
        if (i > 0) await page.keyboard.press("Tab");
        await expect(stop, `stop ${i + 1}`).toBeFocused();
        await expectGoodRing(page, `ring of stop ${i + 1}`);
      }
      await page.keyboard.press("Tab");
      expect(await inMain(), "the focus leaves main after the last stop").toBe(false);
      // Stop 15 is See all.
      await expected[14].focus();
      await page.keyboard.press("Enter");
      await expect(page.locator(".browse-list > li").nth(4).getByRole("link")).toBeFocused();
      await expectGoodRing(page, "ring of card 5");
    });
  }
}
