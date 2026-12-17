import { expect, test } from "@playwright/test";

import { locales, noConsoleErrors, texts } from "./b12t";
import { checkPage } from "./b12t-check";
import { proof } from "./b12t-proof";
import { field, openDraft, parts } from "./b13t";
import { axeEachTheme } from "./b13t-axe";
import { saveSettings, settingModes } from "./pages";

// K6: the editor, the editor with errors and the preview, in en and ms, each theme, standard and all settings on.
for (const mode of settingModes) {
  for (const locale of locales) {
    test(`${locale}: K6 axe on the draft editor in each theme (${mode.name})`, async ({ page }) => {
      const [t, main] = [texts[locale].DraftEditor, page.getByRole("main")];
      const done = noConsoleErrors(page);
      await saveSettings(page, mode.storage);
      await openDraft(page, locale);
      await checkPage(page, 1280);
      for (const part of parts) expect((await field(page, locale, part).boundingBox())!.height).toBeGreaterThanOrEqual(44);
      await axeEachTheme(page);
      await field(page, locale, "title").fill("");
      await main.getByRole("button", { name: t.preview }).click();
      await expect(main.getByRole("alert")).toBeVisible();
      await axeEachTheme(page);
      await field(page, locale, "title").fill("Help Luna");
      await main.getByRole("button", { name: t.preview }).click();
      await expect(main.locator("h1")).toHaveText(t.previewTitle);
      await checkPage(page, 1280);
      await axeEachTheme(page);
      if (mode.name === "standard") await proof(page, locale === "en" ? "k6" : "k6-ms");
      done();
    });
  }
}
