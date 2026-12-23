import { expect } from "@playwright/test";

import { proof } from "../b12t-proof";
import { downPort } from "../b20t/down";
import { locales, messages } from "../b44-tester/steps";
import { colourFaults } from "../b78/colours";
import { fontFaults } from "../b78/fonts";
import { test } from "../consoleErrors";
import { allowed, cases, discoverHeading, headings } from "./downHeadings";

// The API does not answer: API_URL of the web app is the closed port B20_API_DOWN_PORT. Use --workers=1.
test.skip(!downPort, "Only for the API down run.");

for (const locale of locales) {
  for (const { path, text } of cases) {
    test(`/${locale}${path} at 320 CSS px: the error state has the fonts and the greens of Discover and fits`, async ({ page }) => {
      await page.setViewportSize({ width: 320, height: 800 });
      const heading = await discoverHeading(page, locale);
      await page.goto(`/${locale}${path}`);
      await expect(page.locator("main").getByText(text(messages[locale])).first()).toBeVisible();
      await page.evaluate(() => document.fonts.ready);
      if (path === "/sponsors") await proof(page, locale === "en" ? "k4-down" : "k4-down-ms", [320]);
      expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBe(0);
      // The dark sections of Discover have cream headings; the check reads the headings on cream.
      const found = await page.evaluate(headings, ":is(main h1, main h2, main h3, main h4):not(.pk-dark *)");
      expect(found.length).toBeGreaterThan(0);
      expect(found.filter((each) => each.font !== heading.font || each.color !== heading.color)).toEqual([]);
      expect(await page.evaluate(fontFaults)).toEqual([]);
      expect(await page.evaluate(colourFaults, allowed)).toEqual([]);
    });
  }
}
