import { expect } from "@playwright/test";

import { locales } from "../b12t";
import { test } from "../consoleErrors";
import { readDemo, setDemo } from "../demoStore";
import { expectNotSaved, failFirstSave } from "./flow";
import { expectFacts, expectStep3 } from "./screen";
import { addressId } from "./tab";
import { facts, shownFacts, typed } from "./words";

for (const locale of locales) {
  const { title, story } = typed[locale];

  test(`${locale}: a corrected fact in step 2 stays after a reload`, async ({ page }) => {
    const { t, main, button, preview } = await failFirstSave(page, locale);
    await page.reload();
    await button(t.NewCampaign.back).click();
    await main.getByLabel(t.NewCampaign.careNeedLabel).fill("Vaksin kedua");
    await button(t.NewCampaign.continue).click();
    await expectStep3(page, locale, story);
    await page.reload();
    await expectStep3(page, locale, story);
    await expectFacts(page, shownFacts[locale].map((fact) => (fact === facts.care ? "Vaksin kedua" : fact)));
    await expect(main).not.toContainText(facts.care);
    await expect(preview.getByRole("heading", { level: 2 })).toHaveText(title);
  });

  test(`${locale}: a Draft that the demo has already stays the same after the failed save and the reload`, async ({ page }) => {
    await page.goto(`/${locale}/shelters/demo`);
    const first = { id: "first", animalName: "Milo", species: "dog", age: "", careNeed: "Food", target: 500, evidenceName: "a.pdf", photo: "data:image/png;base64,AA==", createdAt: "2026-12-30T10:00:00.000Z", status: "draft" };
    await setDemo(page, [first]);
    await failFirstSave(page, locale);
    await page.reload();
    await expectNotSaved(page, locale);
    expect(addressId(page)).not.toBe("first");
    expect((await readDemo(page)).campaigns).toEqual([first]);
  });
}
