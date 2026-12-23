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

type Texts = (typeof messages)["en"];

/** Each page with its error text when the API does not answer. */
const cases = [
  { path: "", text: (t: Texts) => t.Browse.loadError },
  { path: "/sponsors", text: (t: Texts) => t.Browse.loadError },
  { path: "/campaigns/milo-vaccines", text: (t: Texts) => t.Campaign.loadErrorTitle },
  { path: "/shelters/demo", text: (t: Texts) => t.Shelter.donationsError },
];

for (const locale of locales) {
  for (const { path, text } of cases) {
    test(`/${locale}${path} at 320 CSS px: the error state has the fonts and the greens of Discover and fits`, async ({ page }) => {
      await page.setViewportSize({ width: 320, height: 800 });
      await page.goto(`/${locale}${path}`);
      await expect(page.locator("main").getByText(text(messages[locale])).first()).toBeVisible();
      await page.evaluate(() => document.fonts.ready);
      if (path === "/sponsors") await proof(page, locale === "en" ? "k4-down" : "k4-down-ms", [320]);
      expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBe(0);
      expect(await page.evaluate(fontFaults)).toEqual([]);
      expect(await page.evaluate(colourFaults, allowed)).toEqual([]);
    });
  }
}
