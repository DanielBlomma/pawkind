import { expect } from "@playwright/test";

import { pages, shellOrder } from "./data";
import { test } from "./fixture";

test("K3: the skip link is the first focus on each page, in en and ms", async ({ page }) => {
  for (const locale of ["en", "ms"] as const) {
    for (const path of pages) {
      await page.goto(`/${locale}${path}`);
      await page.keyboard.press("Tab");
      await expect(page.getByRole("link", { name: shellOrder[locale][0] }), `/${locale}${path}`).toBeFocused();
      await expect(page.getByRole("link", { name: shellOrder[locale][0] })).toBeInViewport({ ratio: 1 });
    }
  }
});
