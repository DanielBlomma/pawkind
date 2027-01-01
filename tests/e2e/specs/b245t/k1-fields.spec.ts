import { expect } from "@playwright/test";

import { expectSeen } from "../axeStates/seen";
import { panelOf, stories } from "../b180/suggestions";
import { test } from "../consoleErrors";
import { cases, openEditor, own, retype } from "./own";
import { expectSteady } from "./steady";
import { startTrack } from "./track";

/** K1: the focus is in the story, in the field above the panel, and in the last field. */
for (const at of cases) {
  test(`K1 ${at.name}: the story, the title and the last field stay`, async ({ page }) => {
    const { locale } = at;
    await openEditor(page, at);
    const { texts } = panelOf(page, locale);
    const [warm, standard] = stories(locale);
    const { story, need } = own[locale];
    const both = [warm, standard];
    await expect(texts).toHaveText([warm]);

    for (const last of ["story", "title", "need"] as const) {
      await test.step(`a suggestion appears, the focus is in ${last}`, async () => {
        await startTrack(page.locator(`#nc-${last}`));
        await retype(page, "story", story);
        if (last !== "story") await retype(page, last, need);
        await expect(texts).toHaveText(both, { timeout: 5000 });
        await expectSeen(texts.last());
        await page.keyboard.type(" 2");
        await expectSteady(page, [warm], both);
        await expect(page.locator(`#nc-${last}`)).toHaveValue(`${last === "story" ? story : need} 2`);
      });
      await test.step("the same text in the story: the suggestion goes away", async () => {
        await page.locator("#nc-story").click();
        await startTrack(page.locator("#nc-story"));
        await retype(page, "story", standard);
        await expect(texts).toHaveText([warm]);
        await page.waitForTimeout(1200);
        await expectSteady(page, both, [warm]);
      });
    }
  });
}
