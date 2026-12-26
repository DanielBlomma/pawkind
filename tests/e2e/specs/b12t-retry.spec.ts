import { expect, test } from "@playwright/test";

import { locales, noConsoleErrors, texts } from "./b12t";
import { fillSteps } from "./b12t-flow";
import { leaveSaved, saveStatus } from "./b180/saved";

const stored = () => JSON.parse(localStorage.getItem("pawkind-demo") ?? "{}").campaigns?.length ?? 0;

// B-12: when the browser does not keep the Draft, the status shows an error, and the next change makes one Draft (B-180).
for (const locale of locales) {
  const { NewCampaign: t, DraftEditor: d } = texts[locale];

  test(`${locale}: a change after a failed save makes one Draft`, async ({ page }) => {
    const done = noConsoleErrors(page);
    const main = page.getByRole("main");
    await page.addInitScript(() => {
      const original = Storage.prototype.setItem;
      let fail = true;
      Storage.prototype.setItem = function (key, value) {
        if (key === "pawkind-demo" && fail) {
          fail = false;
          throw new DOMException("full", "QuotaExceededError");
        }
        original.call(this, key, value);
      };
    });
    await fillSteps(page, locale);
    await main.getByRole("button", { name: t.continue }).click();
    await expect(saveStatus(page)).toHaveText(d.saveStatus.failed);
    await main.getByLabel(d.parts.title).fill("Luna");
    await leaveSaved(page, locale);
    await expect(page).toHaveURL(`/${locale}/shelters/demo`);
    expect(await page.evaluate(stored)).toBe(1);
    done();
  });
}
