import { expect, type Page } from "@playwright/test";

import { locales } from "../b12t";
import { expectSaved, saveStatus } from "../b180/saved";
import { test } from "../consoleErrors";
import { demoKey, readDemo } from "../demoStore";
import { openDemo } from "./draft";
import { words } from "./words";

/** The browser has no space for the demo store, until the next page load. */
const fullStorage = (page: Page) =>
  page.evaluate((key) => {
    const real = Storage.prototype.setItem;
    Storage.prototype.setItem = function (name, value) {
      if (name === key) throw new DOMException("full", "QuotaExceededError");
      real.call(this, name, value);
    };
  }, demoKey);

for (const locale of locales) {
  test(`${locale}: K3 the demo store is full: the status says it, the text stays, and a reload saves it`, async ({ page }) => {
    const { t, field } = await openDemo(page, locale);
    const { story } = words[locale];
    await fullStorage(page);
    await field("story").fill(story);
    await expect(saveStatus(page)).toHaveText(t.DraftEditor.saveStatus.failed);
    await expect(field("story")).toHaveValue(story);
    await page.reload();
    await expect(field("story")).toHaveValue(story);
    await expectSaved(page, locale);
    expect((await readDemo(page)).campaigns).toMatchObject([{ parts: { story } }]);
  });
}
