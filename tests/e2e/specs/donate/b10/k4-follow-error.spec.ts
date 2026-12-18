import { expect } from "@playwright/test";

import { test } from "../../consoleErrors";
import { confirm20, storedReceipts, text } from "./helpers";

for (const locale of ["en", "ms"] as const) {
  test(`/${locale} when the browser does not keep the follow, an error shows, and the donor can leave`, async ({ page }) => {
    await page.addInitScript(() => {
      const setItem = Storage.prototype.setItem;
      Storage.prototype.setItem = function (key: string, value: string) {
        if (key === "pawkind-follows") throw new DOMException("The quota has been exceeded.", "QuotaExceededError");
        return setItem.call(this, key, value);
      };
    });
    await confirm20(page, locale);
    const t = text[locale];
    await page.getByRole("button", { name: t.follow }).click();
    await expect(page.locator(".donate-error").getByText(t.followError)).toBeVisible();
    await expect(page.getByRole("button", { name: t.follow })).toHaveAttribute("aria-pressed", "false");
    expect(await storedReceipts(page)).toHaveLength(1);
    await page.getByRole("main").getByRole("link", { name: t.discover }).click();
    await expect(page).toHaveURL(`/${locale}`);
  });
}
