import { expect, test } from "@playwright/test";

import { locales, noConsoleErrors, stepText, texts } from "./b12t";
import { checkPage } from "./b12t-check";
import { fillSteps, saveDraft } from "./b12t-flow";
import { saveSettings, settingModes } from "./pages";

// B-12 K5 at 320 CSS px in each theme: each step, also with errors, and the dashboard with a new Draft.
for (const locale of locales) {
  for (const mode of settingModes) {
    test(`${locale}: K5 axe, reflow, visible content and 44×44 targets at 320 CSS px (${mode.name})`, async ({ page }) => {
      const done = noConsoleErrors(page);
      const t = texts[locale].NewCampaign;
      const main = page.getByRole("main");
      const h1 = main.getByRole("heading", { level: 1 });
      await saveSettings(page, mode.storage);
      await page.setViewportSize({ width: 320, height: 640 });
      await page.goto(`/${locale}/shelters/new`);
      await main.getByRole("button", { name: t.continue }).click();
      await expect(main.getByRole("alert")).toBeVisible();
      await checkPage(page, 320);
      await fillSteps(page, locale);
      await main.getByLabel(t.targetLabel).fill("");
      await main.getByRole("button", { name: t.continue }).click();
      await expect(main.getByRole("alert")).toBeVisible();
      await checkPage(page, 320);
      await main.getByRole("button", { name: t.back }).click();
      await expect(main.getByRole("img")).toBeVisible();
      await checkPage(page, 320);
      await main.getByRole("button", { name: t.continue }).click();
      await main.getByLabel(t.targetLabel).fill("50000");
      await main.getByRole("button", { name: t.continue }).click();
      await expect(h1).toContainText(stepText(locale, 3));
      await checkPage(page, 320);
      await main.getByRole("button", { name: t.back }).click();
      await saveDraft(page, locale);
      await expect(main.locator("li").first()).toContainText("Luna");
      await checkPage(page, 320);
      done();
    });
  }
}
