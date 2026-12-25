import { expect } from "@playwright/test";

import { shot } from "../b139t/shots";
import { check } from "../b168t/check";
import type { Tile } from "../b168t/tiles";
import { locales, texts } from "../b19/login";
import { test } from "../consoleErrors";
import { setTheme, themes } from "../themes";
import { campaignUrl, hold } from "./change";
import { imageOf, openDemo } from "./kit";
import { push } from "./push";

const keys = [["square", "Enter"], ["vertical", "Space"]] as const;

// B-143 K4 (tester): only the keyboard. From the summary, Tab goes to the square and then to the vertical button. Enter
// and Space download the file. The focus stays on the button before, during and after the wait, with an outline of 2 px
// at 3:1 on its real pixels (B-168), in each theme. Each button is 44 x 44 px or more.
for (const locale of locales) {
  for (const width of [1280, 390]) {
    test(`k4 keys /${locale} ${width}: the two buttons work, and the focus stays visible`, async ({ page, context }) => {
      test.setTimeout(120_000);
      await page.setViewportSize({ width, height: 844 });
      const decoder = await context.newPage();
      await page.bringToFront();
      const kit = await openDemo(page, locale);
      const tiles: Tile[] = [];
      for (const theme of themes) {
        await setTheme(page, theme);
        await kit.locator("summary").focus();
        for (const [size, key] of keys) {
          const { button, note } = imageOf(kit, size, locale);
          await page.keyboard.press("Tab");
          const focused = async () => {
            await expect(button).toBeFocused();
            expect(await check(page, decoder, tiles, theme)).toContain(texts[locale].ShareKit.image[size].download);
          };
          await focused();
          const release = await hold(page, campaignUrl);
          await page.keyboard.press(key);
          await expect(note).toHaveText(texts[locale].ShareKit.making);
          await focused();
          const file = page.waitForEvent("download");
          release();
          await file;
          await push(page, kit, size, locale, "Milo", key);
          await focused();
          const { width: wide, height } = (await button.boundingBox())!;
          expect(Math.min(wide, height)).toBeGreaterThanOrEqual(44);
          await page.unroute(campaignUrl);
        }
      }
      if (locale === "ms" && width === 390) await shot(page, "k4", kit);
    });
  }
}
