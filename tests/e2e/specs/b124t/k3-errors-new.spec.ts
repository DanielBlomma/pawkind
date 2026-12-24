import { expect } from "@playwright/test";

import { locales, stepText, texts } from "../b12t";
import { fillSteps } from "../b12t-flow";
import { test } from "../consoleErrors";
import { expectSummary } from "./summary";

/** B-124 criterion 3: the error cases of step 2 do not change. An empty age is still accepted. */
for (const locale of locales) {
  test(`${locale}: step 2 with empty text fields gives the error summary; an empty age is accepted`, async ({ page }) => {
    const t = texts[locale].NewCampaign;
    const main = page.getByRole("main");
    const step = (n: number) => expect(main.getByRole("heading", { level: 1 })).toContainText(stepText(locale, n));
    await fillSteps(page, locale);
    for (const name of [t.animalNameLabel, t.ageLabel, t.careNeedLabel, t.targetLabel]) {
      await main.getByLabel(name, { exact: true }).fill("");
    }
    await main.getByRole("button", { name: t.continue }).click();
    await step(2);
    await expectSummary(page, [
      [t.errors.animalNameRequired, "nc-animalName"],
      [t.errors.careNeedRequired, "nc-careNeed"],
      [t.errors.target.required, "nc-target"],
    ]);
    await fillSteps(page, locale);
    await main.getByLabel(t.ageLabel, { exact: true }).fill("");
    await main.getByRole("button", { name: t.continue }).click();
    await step(3);
  });
}
