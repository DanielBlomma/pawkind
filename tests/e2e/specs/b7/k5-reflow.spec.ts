import { expect, type Page } from "@playwright/test";

import { test } from "../consoleErrors";
import { saveSettings, settingModes } from "../pages";
import { proof } from "../proofSteps";
import { expectList, locales, search, select } from "./steps";

/** The width of the horizontal scroll, and each element outside the page. */
async function overflow(page: Page) {
  return page.evaluate(() => {
    const width = document.documentElement.clientWidth;
    const outside: string[] = [];
    for (const element of document.body.querySelectorAll("*")) {
      const rect = element.getBoundingClientRect();
      if (rect.width > 0 && (rect.left < -0.5 || rect.right > width + 0.5)) outside.push(element.outerHTML.slice(0, 80));
    }
    return { scroll: document.documentElement.scrollWidth - width, outside };
  });
}

for (const mode of settingModes) {
  for (const locale of locales) {
    test(`K5 /${locale} at 320 CSS px has no horizontal scroll in each state of the list (${mode.name})`, async ({ page }) => {
      await page.setViewportSize({ width: 320, height: 640 });
      await saveSettings(page, mode.storage);
      await page.goto(`/${locale}`);
      expect(await overflow(page)).toEqual({ scroll: 0, outside: [] });
      await select(page, locale, "causeLabel").selectOption("sterilisation");
      await expectList(page, locale, ["oyen-sterilisation", "max-sterilisation"]);
      expect(await overflow(page)).toEqual({ scroll: 0, outside: [] });
      await search(page, locale).fill("zebra");
      await expectList(page, locale, []);
      expect(await overflow(page)).toEqual({ scroll: 0, outside: [] });
      if (locale === "en" && mode.name === "standard") await proof(page, "k5-320", search(page, locale));
    });
  }
}
