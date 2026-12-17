import { expect, test } from "@playwright/test";

import { locales, noConsoleErrors, texts } from "./b12t";
import { proof } from "./b12t-proof";
import { openDraft } from "./b13t";

// K5: the heading of the draft text and the heading of the photo tips each show the label Suggestion (Cadangan).
for (const locale of locales) {
  test(`${locale}: K5 the draft and the photo tips have the label Suggestion`, async ({ page }) => {
    const [t, main] = [texts[locale].DraftEditor, page.getByRole("main")];
    const done = noConsoleErrors(page);
    await openDraft(page, locale);
    for (const title of [t.textTitle, t.tipsTitle]) {
      const heading = main.getByRole("heading", { level: 2, name: `${title} ${t.suggestion}`, exact: true });
      await expect(heading).toBeVisible();
      const label = heading.getByText(t.suggestion, { exact: true });
      await expect(label).toBeVisible();
      expect((await label.boundingBox())!.width).toBeGreaterThan(20);
    }
    const labels = main.getByText(t.suggestion, { exact: true });
    await expect(labels).toHaveCount(2);
    await proof(page, locale === "en" ? "k5" : "k5-ms");
    done();
  });
}
