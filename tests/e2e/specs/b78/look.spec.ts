import { expect } from "@playwright/test";

import { creamSectionTheme } from "../../../../packages/design-system/src/themes/creamSection";
import { defaultTheme } from "../../../../packages/design-system/src/themes/default";
import { prepare, prototypePages } from "../b16/prototypePages";
import { test } from "../consoleErrors";
import { locales } from "../pages";
import { colourFaults } from "./colours";
import { fontFaults } from "./fonts";

// The greens of Daniel's artifact, the same as the cream section of Discover (B-78).
const agreed = { foreground: "#10241B", "foreground-muted": "#43574D", "primary-action": "#10241B", link: "#10241B" };
const rgb = (hex: string) => `rgb(${[1, 3, 5].map((at) => parseInt(hex.slice(at, at + 2), 16)).join(", ")})`;
const allowed = { page: Object.values(defaultTheme).map(rgb), cream: Object.values(creamSectionTheme).map(rgb) };

// The not-found campaign page is a 404 document. consoleErrors removes only the native 404 message of that document.
test.use({ document404: true });

for (const locale of locales) {
  for (const path of prototypePages) {
    test(`/${locale}${path} uses the fonts and the greens of Discover`, async ({ page }) => {
      await prepare(page);
      await page.goto(`/${locale}${path}`);
      await expect(page.locator("main h1")).toBeVisible();
      await page.evaluate(() => document.fonts.ready);
      const tokens = await page.evaluate((names) => {
        const style = getComputedStyle(document.documentElement);
        return Object.fromEntries(names.map((name) => [name, style.getPropertyValue(`--pk-color-${name}`).trim()]));
      }, Object.keys(agreed));
      expect(tokens).toEqual(agreed);
      expect(await page.evaluate(fontFaults)).toEqual([]);
      expect(await page.evaluate(colourFaults, allowed)).toEqual([]);
    });
  }
}
