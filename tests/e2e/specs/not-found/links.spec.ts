import { expect, test } from "@playwright/test";

import { expectPageInLocale, langTitle } from "./locale";
import { messages, ms, otherLocale } from "./messages";

for (const javaScriptEnabled of [true, false]) {
  test.describe(langTitle(javaScriptEnabled), () => {
    test.use({ javaScriptEnabled });

    // "a.b": a path with a dot (B-45). The link name is "EN English" or "BM Bahasa Melayu": the name is not exact.
    for (const rest of ["xx", "a.b"]) {
      for (const from of ["en", "ms"] as const) {
        const to = otherLocale[from];
        test(`the language link on /${from}/${rest} opens the 404 page in ${to}`, async ({ page }) => {
          await page.goto(`/${from}/${rest}`);
          const response = page.waitForResponse((answer) => new URL(answer.url()).pathname === `/${to}/${rest}`);
          await page.getByRole("banner").getByRole("link", { name: messages[to].Languages[to] }).click();
          expect((await response).status()).toBe(404);
          await expect(page).toHaveURL(`/${to}/${rest}`);
          await expectPageInLocale(page, to);
        });
      }
    }

    test("the Discover link of /ms/a/b/c opens Discover in ms", async ({ page }) => {
      await page.goto("/ms/a/b/c");
      await page.getByRole("main").getByRole("link", { name: ms.NotFound.link }).click();
      await expect(page).toHaveURL("/ms");
      await expect(page.locator("html")).toHaveAttribute("lang", "ms");
    });
  });
}
