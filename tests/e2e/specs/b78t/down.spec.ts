import { expect } from "@playwright/test";

import { defaultTheme } from "../../../../packages/design-system/src/themes/default";
import { proof } from "../b12t-proof";
import { downPort } from "../b20t/down";
import { locales, messages } from "../b44-tester/steps";
import { colourFaults } from "../b78/colours";
import { fontFaults } from "../b78/fonts";
import { test } from "../consoleErrors";

// The API does not answer: API_URL of the web app is the closed port B20_API_DOWN_PORT. Use --workers=1.
test.skip(!downPort, "Only for the API down run.");

const rgb = (hex: string) => `rgb(${[1, 3, 5].map((at) => parseInt(hex.slice(at, at + 2), 16)).join(", ")})`;
const allowed = Object.values(defaultTheme).map(rgb);

/** Each page with its error text when the API does not answer. */
const cases = (t: (typeof messages)["en"]) => [
  { path: "", text: t.Browse.loadError },
  { path: "/sponsors", text: t.Browse.loadError },
  { path: "/campaigns/milo-vaccines", text: t.Campaign.loadErrorTitle },
  { path: "/shelters/demo", text: t.Shelter.donationsError },
];

for (const locale of locales) {
  test(`/${locale}: the error states have the fonts and the greens of Discover and fit 320 CSS px`, async ({ page }) => {
    for (const { path, text } of cases(messages[locale])) {
      await page.goto(`/${locale}${path}`);
      await expect(page.locator("main").getByText(text).first()).toBeVisible();
      await page.evaluate(() => document.fonts.ready);
      expect(await page.evaluate(fontFaults), path).toEqual([]);
      expect(await page.evaluate(colourFaults, allowed), path).toEqual([]);
      await page.setViewportSize({ width: 320, height: 800 });
      expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth), path).toBe(0);
      if (path === "/sponsors") await proof(page, locale === "en" ? "k4-down" : "k4-down-ms", [320]);
      await page.setViewportSize({ width: 1280, height: 800 });
    }
  });
}
