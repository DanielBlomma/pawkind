import { expect } from "@playwright/test";

import { expectSeen } from "../axeStates/seen";
import { panelOf, stories } from "../b180/suggestions";
import { test } from "../consoleErrors";
import { cases, expectInStory, openEditor, own, retype } from "./own";
import { expectSteady } from "./steady";
import { startTrack } from "./track";

/** K1: a push on a suggestion puts its text and the focus in the story. Then a button of the panel has the focus. */
for (const at of cases) {
  test(`K1 ${at.name}: a push, then the button with the focus stays when a suggestion appears above it`, async ({ page }) => {
    const { locale } = at;
    const { preview } = await openEditor(page, at);
    const { t, panel, items, texts, use } = panelOf(page, locale);
    const [warm, standard] = stories(locale);
    const back = panel.getByRole("button", { name: t.back });
    await retype(page, "story", own[locale].story);
    await expect(texts).toHaveText([warm, standard], { timeout: 5000 });
    await expect(back).toHaveCount(0);
    await use.click();
    await expectInStory(page, warm);
    await expectSeen(preview.getByText(warm, { exact: true }));
    await expectSeen(back);
    await expect(texts).toHaveText([standard]);
    await page.waitForTimeout(1200);

    // Tab goes from the story to the button of the one suggestion.
    await page.keyboard.type(" 2");
    await startTrack(page);
    await page.keyboard.press("Tab");
    await expect(texts).toHaveText([warm, standard], { timeout: 5000 });
    await expectSteady(page, "BUTTON", [standard], [warm, standard]);
    await expect(items.last().getByRole("button")).toBeFocused();
    await expect(back).toBeVisible();
  });
}
