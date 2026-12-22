import { randomUUID } from "node:crypto";

import { expect } from "@playwright/test";

import { test } from "../../consoleErrors";
import { saveSettings, settingModes } from "../../pages";
import { receiptRef } from "../steps";
import { locales } from "./seen";
import { expectAxeInThemes } from "./themes";
import { texts } from "./texts";

// The changed screens: the review page, the review page with the rejected error, and the receipt of the API.
for (const mode of settingModes) {
  for (const locale of locales) {
    test(`B-21 /${locale} review, rejected error and receipt pass axe in each theme (${mode.name})`, async ({ page }) => {
      const t = texts[locale];
      const key = randomUUID();
      const review = `/${locale}/campaigns/milo-vaccines/donate/review`;
      const confirm = page.getByRole("main").getByRole("button", { name: t.confirm });
      await saveSettings(page, mode.storage);
      await page.goto(`${review}?amount=20&method=duitnow_qr&key=${key}`);
      await expect(confirm).toBeEnabled();
      await expectAxeInThemes(page, "review");
      await confirm.click();
      await receiptRef(page);
      await expectAxeInThemes(page, "receipt");
      await page.goto(`${review}?amount=30&method=duitnow_qr&key=${key}`);
      await confirm.click();
      await expect(page.getByRole("main").getByRole("alert")).toHaveText(t.rejected);
      await expectAxeInThemes(page, "rejected");
    });
  }
}
