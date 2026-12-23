import { expect } from "@playwright/test";

import { test } from "../consoleErrors";
import { saveSettings } from "../pages";
import { expectPart } from "./helpPart";
import { locales, widths } from "./model";
import { picture } from "./picture";

// K5 (B-71): the help page explains the label in simple words (en, ms).
for (const locale of locales) {
  for (const width of widths) {
    test(`K5 /${locale}/help at ${width}: a part explains the label in simple words`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      await page.goto(`/${locale}/help`);
      const [title, text] = await expectPart(page, locale);
      await text.scrollIntoViewIfNeeded();
      for (const part of [title, text]) await expect(part).toBeInViewport({ ratio: 1 });
      await picture(page, `k5-${locale === "en" ? "" : "ms-"}${width}`);
    });
  }

  test(`K5 /${locale}/help at 320 px with Larger text: the part is fully visible`, async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 800 });
    await saveSettings(page, { "pawkind-text-size": "large" });
    await page.goto(`/${locale}/help`);
    await expect(page.locator("html")).toHaveAttribute("data-text-size", "large");
    for (const part of await expectPart(page, locale)) {
      // In the centre: at the edge of the viewport, a sub-pixel top can leave 0.03 px out (B-78 T6).
      await part.evaluate((element) => element.scrollIntoView({ block: "center", behavior: "instant" }));
      await expect(part).toBeInViewport({ ratio: 1 });
    }
  });
}
