import { expect } from "@playwright/test";

import { expectSeen } from "../axeStates/seen";
import { panelOf, stories } from "../b180/suggestions";
import { test } from "../consoleErrors";
import { cases, openEditor, own, retype } from "./own";
import { expectSteady } from "./steady";
import { startTrack } from "./track";

/** K1: type a story, click the next field at once and type there. The new suggestion appears above it. */
for (const at of cases) {
  test(`K1 ${at.name}: the next field stays in each frame when a suggestion appears`, async ({ page }, info) => {
    const { locale } = at;
    const { field } = await openEditor(page, at);
    const { texts, panel } = panelOf(page, locale);
    const [warm, standard] = stories(locale);
    await expectSeen(panel);
    await expect(texts).toHaveText([warm]);

    await startTrack(page);
    await retype(page, "story", own[locale].story);
    await retype(page, "need", own[locale].need);
    await expect(texts).toHaveText([warm, standard], { timeout: 5000 });
    await page.keyboard.type(" 24");
    await page.waitForTimeout(300);

    await expectSteady(page, "nc-need", [warm], [warm, standard]);
    await expect(field("need")).toHaveValue(`${own[locale].need} 24`);
    await expect(field("story")).toHaveValue(own[locale].story);
    await expect(field("need")).toBeInViewport({ ratio: 1 });
    await expectSeen(texts.last());
    await page.screenshot({ path: info.outputPath("after.png") });
  });
}
