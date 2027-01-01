import { expect } from "@playwright/test";

import { panelOf, stories } from "../b180/suggestions";
import { test } from "../consoleErrors";
import { cases, openEditor, own, retype } from "./own";
import { expectOnlyWheel, putNeed, turn } from "./wheel";

/** K1: the shelter turns the wheel while the suggestion appears. The control run has the same wheel and no change. */
for (const at of cases) {
  for (const dy of [10, -10]) {
    test(`K1 ${at.name}: only the wheel (${dy} px) moves the page`, async ({ page }) => {
      const { locale, size } = at;
      const { field } = await openEditor(page, at);
      const { texts } = panelOf(page, locale);
      const [warm, standard] = stories(locale);
      const { story, need } = own[locale];
      const start = size.height / 2 + dy * 9;

      // The field is in the window, then it is below the window.
      for (const [part, top] of [["top", start], ["scroll", size.height + 250]] as const) {
        await retype(page, "story", standard);
        await expect(texts).toHaveText([warm]);
        await page.waitForTimeout(1200);
        await retype(page, "story", story);
        await retype(page, "need", need);
        await putNeed(page, top);
        const frames = await turn(page, dy);
        await expect(texts).toHaveText([warm, standard]);
        if (part === "scroll") await page.evaluate((y) => window.scrollTo(0, y), frames[0].scroll);
        else await putNeed(page, top);
        expectOnlyWheel(frames, await turn(page, dy), part);
        await expect(field("need")).toBeFocused();
      }
    });
  }
}
