import { expect } from "@playwright/test";

import { expectSeen } from "../axeStates/seen";
import { panelOf, stories } from "../b180/suggestions";
import { test } from "../consoleErrors";
import { expectEarlierButton } from "./earlier";
import { cases, expectInStory, openEditor, own, retype } from "./own";
import { expectSteady } from "./steady";
import { startTrack } from "./track";
import { putNeed } from "./wheel";

/** K1: the button for the earlier text appears and goes away. */
for (const at of cases) {
  test(`K1 ${at.name}: the button for the earlier text`, async ({ page }) => {
    const { locale } = at;
    await openEditor(page, at);
    const { t, panel, texts, use } = panelOf(page, locale);
    const [warm, standard] = stories(locale);
    const { story, need } = own[locale];
    const back = panel.getByRole("button", { name: t.back });
    const needStays = async () => {
      // With a part of the panel in the window, the browser does not correct the scroll.
      await putNeed(page, at.size.height - 200);
      await startTrack(page.locator("#nc-need"));
      await retype(page, "need", need);
      await expect(texts).toHaveText([warm, standard], { timeout: 5000 });
      await expectSteady(page, [standard], [warm, standard]);
    };
    await retype(page, "story", story);
    await expect(texts).toHaveText([warm, standard], { timeout: 5000 });
    await use.click();
    await expectInStory(page, warm);
    await expectSeen(back);
    await page.waitForTimeout(1200);

    await back.click();
    await expectInStory(page, story);
    await expect(back).toHaveCount(0);
    await needStays();

    await page.locator("#nc-story").evaluate((element) => element.scrollIntoView());
    await expectEarlierButton(page, locale);
    await use.click();
    await expectInStory(page, warm);
    await page.waitForTimeout(1200);
    await retype(page, "story", `${story} 2`);
    await expectSeen(back);
    await needStays();
  });
}
