import { expect, test } from "@playwright/test";

import { locales, noConsoleErrors, photo, stepText, texts } from "./b12t";
import { at320, checkPage } from "./b12t-check";
import { fillFacts } from "./b12t-flow";
import { saveSettings, settingModes } from "./pages";

// B-12 K5 at 320 CSS px in each theme: each step, also with errors.
for (const locale of locales) {
  for (const [index, mode] of settingModes.entries()) {
    test(`${locale}: K5 each step: axe, reflow, visible content and 44×44 targets at 320 px (${mode.name})`, async ({ page }) => {
      const done = noConsoleErrors(page);
      const t = texts[locale].NewCampaign;
      const main = page.getByRole("main");
      const next = main.getByRole("button", { name: t.continue });
      const at = (state: string) => at320(page, `k5-${locale}-${index ? "all" : "std"}-${state}`);
      await saveSettings(page, mode.storage);
      await page.setViewportSize({ width: 320, height: 640 });
      await page.goto(`/${locale}/shelters/new`);
      await next.click();
      await expect(main.getByRole("alert")).toBeVisible();
      await at("step1-error");
      await main.getByLabel(t.photoLabel).setInputFiles(await photo(page));
      await expect(main.getByRole("img")).toBeVisible();
      await at("step1");
      await next.click();
      await next.click();
      await expect(main.getByRole("alert").getByRole("link")).toHaveCount(5);
      await at("step2-errors");
      await fillFacts(page, locale);
      await main.getByLabel(t.targetLabel).fill("");
      await next.click();
      await expect(main.getByRole("alert")).toHaveText(new RegExp(t.errors.target.required));
      await checkPage(page, 320);
      await main.getByLabel(t.targetLabel).fill("50000");
      await next.click();
      await expect(main.locator("h1")).toContainText(stepText(locale, 3));
      await at("step3");
      done();
    });
  }
}
