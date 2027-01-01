import { expect } from "@playwright/test";

import { locales } from "../b12t";
import { panelOf, stories } from "../b180/suggestions";
import { openDemo } from "../b180t/draft";
import { words } from "../b180t/words";
import { test } from "../consoleErrors";
import { stopClock } from "./clock";
import { expectSamePlace, sizes, topOf } from "./place";

for (const size of sizes) {
  for (const locale of locales) {
    const [warm, standard] = stories(locale);
    const own = words[locale].story;

    test(`${locale} ${size.width}: K1 a push moves the focus to the story, and the next field stays`, async ({ page }) => {
      await page.setViewportSize(size);
      await page.clock.install();
      const { field } = await openDemo(page, locale);
      const { t, panel, texts, use } = panelOf(page, locale);
      const back = panel.getByRole("button", { name: t.back });
      await field("story").fill(own);
      await expect(texts).toHaveText([warm, standard], { timeout: 5000 });
      const go = await stopClock(page);
      for (const [button, text] of [[use, warm], [back, own]] as const) {
        await button.click();
        await expect(field("story")).toHaveValue(text);
        await expect(field("story")).toBeFocused();
        await expect(field("story")).toBeInViewport();
        if (text === warm) await page.clock.runFor(1500);
      }

      await field("need").click();
      const before = await topOf(field("need"));
      expect(await texts.allTextContents()).toEqual([standard]);
      await go();
      await expect(texts).toHaveText([warm, standard], { timeout: 5000 });
      await expectSamePlace(field("need"), before);
    });
  }
}
