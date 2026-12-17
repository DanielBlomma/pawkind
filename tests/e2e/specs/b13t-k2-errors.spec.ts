import { expect, test } from "@playwright/test";

import { locales, noConsoleErrors, texts } from "./b12t";
import { proof } from "./b12t-proof";
import { field, openDraft, parts } from "./b13t";

// K2 errors: an empty part or a part with only spaces does not reach the preview.
for (const locale of locales) {
  for (const value of ["", "  \n "]) {
    test(`${locale}: K2 each empty part (${JSON.stringify(value)}) gives its error`, async ({ page }) => {
      const [t, main] = [texts[locale].DraftEditor, page.getByRole("main")];
      const done = noConsoleErrors(page);
      await openDraft(page, locale);
      for (const part of parts) await field(page, locale, part).fill(value);
      await main.getByRole("button", { name: t.preview }).click();
      const summary = main.getByRole("alert");
      await expect(main.locator(":focus").getByRole("alert")).toBeVisible();
      for (const part of parts) {
        await expect(summary).toContainText(t.errors.required[part]);
        await expect(field(page, locale, part)).toHaveAttribute("aria-invalid", "true");
        await expect(field(page, locale, part)).toHaveAccessibleDescription(new RegExp(t.errors.required[part]));
      }
      await expect(main.locator("h1")).toHaveText(t.editTitle);
      await expect(main.getByRole("article")).toHaveCount(0);
      if (value === "") await proof(page, locale === "en" ? "k2-empty" : "k2-ms-empty");
      done();
    });
  }
}
