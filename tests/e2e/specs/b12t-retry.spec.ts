import { expect, test } from "@playwright/test";

import { locales, noConsoleErrors, texts } from "./b12t";
import { fillSteps } from "./b12t-flow";

const stored = () => JSON.parse(sessionStorage.getItem("pawkind-new-campaigns") ?? "[]").length;

// B-12: when the browser does not keep the Draft, the step shows an error, and a second Save makes one Draft.
for (const locale of locales) {
  const t = texts[locale].NewCampaign;

  test(`${locale}: Save after a failed save makes one Draft`, async ({ page }) => {
    const done = noConsoleErrors(page);
    const main = page.getByRole("main");
    await page.addInitScript(() => {
      const original = Storage.prototype.setItem;
      let fail = true;
      Storage.prototype.setItem = function (key, value) {
        if (key === "pawkind-new-campaigns" && fail) {
          fail = false;
          throw new DOMException("full", "QuotaExceededError");
        }
        original.call(this, key, value);
      };
    });
    await fillSteps(page, locale);
    await main.getByRole("button", { name: t.continue }).click();
    await main.getByRole("button", { name: t.save }).click();
    await expect(main.getByRole("alert")).toContainText(t.saveError);
    await main.getByRole("button", { name: t.save }).click();
    await expect(page).toHaveURL(`/${locale}/shelters/demo`);
    expect(await page.evaluate(stored)).toBe(1);
    done();
  });
}
