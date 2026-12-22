import { expect, test } from "@playwright/test";

import { expectPageInLocale, langTitle } from "./locale";
import { en, ms } from "./messages";

for (const javaScriptEnabled of [true, false]) {
  test.describe(langTitle(javaScriptEnabled), () => {
    test.use({ javaScriptEnabled });

    // B-45: the language link changes only the locale segment, and never adds a second one.
    test("on /ms/a.b the language links change only the locale, and Bahasa Melayu gives the 404 page in ms", async ({
      page,
    }) => {
      await page.goto("/ms/a.b");
      const languages = page.getByRole("banner");
      await expect(languages.getByRole("link", { name: en.Languages.en })).toHaveAttribute("href", "/en/a.b");
      await expect(languages.getByRole("link", { name: ms.Languages.ms })).toHaveAttribute("href", "/ms/a.b");
      const response = page.waitForResponse((answer) => new URL(answer.url()).pathname === "/ms/a.b");
      await languages.getByRole("link", { name: ms.Languages.ms }).click();
      expect((await response).status()).toBe(404);
      await expect(page).toHaveURL("/ms/a.b");
      await expect(page.getByRole("heading", { level: 1 })).toHaveText(ms.NotFound.title);
      await expectPageInLocale(page, "ms");
    });
  });
}
