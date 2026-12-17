import { expect, test } from "@playwright/test";

import { locales, noConsoleErrors, photo, texts } from "./b12t";
import { proof } from "./b12t-proof";

// B-12 K3, step 2. Each link of the alert moves the focus to a field.
for (const locale of locales) {
  test(`${locale}: K3 each empty required fact gives a clear error at its field`, async ({ page }) => {
    const done = noConsoleErrors(page);
    const t = texts[locale].NewCampaign;
    const e = t.errors;
    const main = page.getByRole("main");
    const alert = main.locator(".new-campaign-summary").getByRole("alert");
    await page.goto(`/${locale}/shelters/new`);
    await main.getByLabel(t.photoLabel).setInputFiles(await photo(page));
    await expect(main.getByRole("img")).toBeVisible();
    const next = main.getByRole("button", { name: t.continue });
    await next.click();
    await next.click();
    await expect(main.locator(".new-campaign-summary")).toBeFocused();
    const fields = [
      [t.animalNameLabel, e.animalNameRequired],
      [t.careNeedLabel, e.careNeedRequired],
      [t.targetLabel, e.target.required],
      [t.evidenceLabel, e.evidence.required],
    ];
    await expect(alert.getByRole("link")).toHaveText([e.animalNameRequired, e.speciesRequired, ...fields.slice(1).map((f) => f[1])]);
    await expect(main.getByRole("group", { name: t.speciesLegend })).toHaveAccessibleDescription(e.speciesRequired);
    for (const [label, error] of fields) {
      await expect(main.getByLabel(label)).toHaveAccessibleDescription(new RegExp(error));
      await expect(main.getByLabel(label)).toHaveAttribute("aria-invalid", "true");
    }
    await expect(main.getByLabel(t.ageLabel)).not.toHaveAttribute("aria-invalid");
    await proof(page, locale === "en" ? "k3" : "k3-ms");
    for (const [label, error] of [...fields, [t.species.cat, e.speciesRequired]]) {
      await alert.getByRole("link", { name: error }).click();
      await expect(main.getByLabel(label)).toBeFocused();
    }
    done();
  });
}
