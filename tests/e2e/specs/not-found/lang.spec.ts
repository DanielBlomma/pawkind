import { expect, test } from "@playwright/test";

import { expectNoAxeIssue } from "./axe";
import { cases } from "./cases";
import { expectPageInLocale, langTitle } from "./locale";
import { pictures, takePictures } from "./pictures";

for (const javaScriptEnabled of [true, false]) {
  test.describe(langTitle(javaScriptEnabled), () => {
    test.use({ javaScriptEnabled });

    for (const { path, url, locale } of cases) {
      test(`${path} is a 404 page in ${locale}`, async ({ page }) => {
        const response = await page.goto(path);
        expect(response?.status()).toBe(404);
        expect(new URL(page.url()).pathname).toBe(url);
        await expectPageInLocale(page, locale);
        if (javaScriptEnabled) {
          await takePictures(page, pictures[path]);
          await expectNoAxeIssue(page);
        }
      });
    }
  });
}
