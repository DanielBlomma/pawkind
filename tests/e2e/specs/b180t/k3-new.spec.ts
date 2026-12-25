import { expect } from "@playwright/test";

import { locales } from "../b12t";
import { editor, fillLuna } from "../b180/editor";
import { expectSaved } from "../b180/saved";
import { test } from "../consoleErrors";
import { readDemo } from "../demoStore";

/** K3 in step 3 of a new demo campaign, on a slow computer: the first key comes at once, and the reload just after it. */
for (const locale of locales) {
  test(`${locale}: K3 a reload just after the first key of a new campaign keeps the draft and its text`, async ({ page }) => {
    const { field, preview } = editor(page, locale);
    await page.goto(`/${locale}/shelters/new`);
    const slow = await page.context().newCDPSession(page);
    await slow.send("Emulation.setCPUThrottlingRate", { rate: 6 });
    await fillLuna(page, locale);
    await field("story").press("End");
    await page.keyboard.press("x");
    const typed = await field("story").inputValue();
    await page.reload();
    await expect(field("story")).toHaveValue(typed);
    expect(typed).toMatch(/Luna.*x$/);
    await expectSaved(page, locale);
    await expect(preview.getByRole("img")).toBeVisible();
    expect((await readDemo(page)).campaigns).toMatchObject([{ animalName: "Luna", parts: { story: typed } }]);
  });
}
