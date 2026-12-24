import { expect } from "@playwright/test";

import { seriousAxeTargets } from "../axeSteps";
import { editControls } from "../b75/edit";
import { locales } from "../b75/shelter";
import { test } from "../consoleErrors";
import { saveSettings, settingModes } from "../pages";
import { setTheme, themes } from "../themes";
import { pictures } from "./proof";

const paths = ["", "/shelter/paws-haven-kl", "/shelter/paws-haven-kl?edit=demo"];

// B-75 criterion 5: no critical or serious axe issue on Discover with the map, on the shelter page and in the demo
// edit mode with a new team card, in en and ms, in each theme and setting mode, at 1280 and 390 CSS px.
for (const locale of locales) {
  for (const path of paths) {
    test(`/${locale}${path}: no critical or serious axe issue`, async ({ page }) => {
      for (const { name, storage } of settingModes) {
        await saveSettings(page, storage);
        for (const width of [1280, 390]) {
          await page.setViewportSize({ width, height: 900 });
          await page.goto(`/${locale}${path}`, { waitUntil: "networkidle" });
          if (path.includes("edit")) await editControls(page, locale).add.click();
          if (!path) await expect(page.locator("#map .map-dot").first()).toBeVisible();
          for (const theme of themes) {
            await setTheme(page, theme);
            expect(await seriousAxeTargets(page), `${name} ${width} ${theme}`).toEqual([]);
          }
        }
      }
      if (locale === "ms" && path === paths[1]) await pictures(page, "k5");
    });
  }
}
