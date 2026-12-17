import { expect, test } from "@playwright/test";

import { locales, noConsoleErrors, pdf, texts } from "./b12t";
import { proof } from "./b12t-proof";

// B-12 K3, step 1: no photo, and a PDF as the photo. The focused summary has role alert, so a screen reader says it.
for (const locale of locales) {
  test(`${locale}: K3 the photo step gives a clear error that a screen reader announces`, async ({ page }) => {
    const done = noConsoleErrors(page);
    const t = texts[locale].NewCampaign;
    const main = page.getByRole("main");
    const summary = main.locator(".new-campaign-summary");
    const input = main.getByLabel(t.photoLabel);
    await page.goto(`/${locale}/shelters/new`);
    await main.getByRole("button", { name: t.continue }).click();
    await expect(summary).toBeFocused();
    await expect(main).toMatchAriaSnapshot(`
      - alert:
        - paragraph: ${t.errorSummary}
        - list:
          - listitem:
            - link "${t.errors.photoRequired}"
    `);
    await expect(input).toHaveAccessibleDescription(new RegExp(t.errors.photoRequired));
    await expect(input).toHaveAttribute("aria-invalid", "true");
    await proof(page, locale === "en" ? "k3-photo" : "k3-ms-photo");

    await input.setInputFiles(pdf);
    await expect(summary.getByRole("alert")).toContainText(t.errors.photoType);
    await expect(input).toHaveAccessibleDescription(new RegExp(t.errors.photoType));
    await expect(main.getByRole("img")).toHaveCount(0);
    await main.getByRole("button", { name: t.continue }).click();
    await expect(summary).toBeFocused();
    await expect(summary.getByRole("link")).toHaveText([t.errors.photoType]);
    done();
  });
}
