import { expect } from "@playwright/test";

import { firstUpdate, locales, milo, texts } from "../b14u";
import { test } from "../consoleErrors";
import { before, expectFields } from "./fields";
import { typeOver } from "./limits";

/** B-124 criterion 3: the update keeps its field and limit. A text of 1,000 characters is published on the campaign page. */
for (const locale of locales) {
  test(`${locale}: update at the maximum length, to the campaign page`, async ({ page }) => {
    const t = texts[locale].Update;
    const main = page.getByRole("main");
    await page.goto(`/${locale}${milo.update}`);
    await expectFields(page, before.update);
    const text = await typeOver(main.getByLabel(t.textLabel, { exact: true }), 1000, "U");
    await main.getByRole("button", { name: t.preview }).click();
    await expect(main.getByRole("heading", { level: 1 })).toHaveText(t.previewTitle);
    await expect(main).toContainText(text);
    await main.getByRole("button", { name: t.publish }).click();
    await expect(page).toHaveURL(`/${locale}/campaigns/${milo.id}#updates`);
    await expect(firstUpdate(page).locator("p")).toHaveText(text);
  });
}
