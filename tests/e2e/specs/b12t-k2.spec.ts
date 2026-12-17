import { expect, test } from "@playwright/test";

import { locales, noConsoleErrors, pdf, stepText, texts } from "./b12t";
import { fillSteps, luna } from "./b12t-flow";
import { proof } from "./b12t-proof";

for (const locale of locales) {
  test(`${locale}: K2 Step X of 3 on each step, and Back keeps all data`, async ({ page }) => {
    const done = noConsoleErrors(page);
    const t = texts[locale].NewCampaign;
    const main = page.getByRole("main");
    const h1 = main.getByRole("heading", { level: 1 });
    const button = (name: string) => main.getByRole("button", { name, exact: true });
    const preview = main.getByRole("img", { name: t.photoPreview });
    await fillSteps(page, locale);
    await button(t.continue).click();
    await expect(h1).toContainText(stepText(locale, 3));

    await button(t.back).click();
    await expect(h1).toContainText(stepText(locale, 2));
    await button(t.back).click();
    await expect(h1).toContainText(stepText(locale, 1));
    await expect(preview).toBeVisible();
    await expect.poll(() => preview.evaluate((e: HTMLImageElement) => e.complete && e.naturalWidth)).toBe(300);
    await expect(main.getByText(t.selectedFile.replace("{name}", "luna.png"))).toBeVisible();
    await proof(page, locale === "en" ? "k2" : "k2-ms");

    await button(t.continue).click();
    await expect(h1).toContainText(stepText(locale, 2));
    await expect(main.getByLabel(t.species.cat)).toBeChecked();
    const values = [t.animalNameLabel, t.ageLabel, t.careNeedLabel, t.targetLabel].map((l) => main.getByLabel(l).inputValue());
    expect(await Promise.all(values)).toEqual([luna.name, luna.age, luna.care, luna.target]);
    await expect(main.getByText(t.selectedFile.replace("{name}", pdf.name))).toBeVisible();
    await button(t.continue).click();
    await expect(h1).toContainText(stepText(locale, 3));
    await expect(main.locator("dd")).toHaveText([luna.name, t.species.cat, luna.age, luna.care, "RM 1,500", pdf.name]);
    done();
  });
}
