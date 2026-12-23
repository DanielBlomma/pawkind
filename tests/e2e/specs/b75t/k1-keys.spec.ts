import { expect } from "@playwright/test";

import { locales } from "../b75/shelter";
import { mapParts, seed } from "../b75map/map";
import { test } from "../consoleErrors";
import { tabTo } from "./keys";

// B-75 criterion 1, only the keyboard from the top of the page: a dot with Enter, a row with Space, the link with Enter.
for (const locale of locales) {
  test(`/${locale}: only the keyboard selects a shelter from a dot and from a row, and opens its page`, async ({ page }) => {
    await page.goto(`/${locale}`, { waitUntil: "networkidle" });
    const { dots, row, card, link } = mapParts(page);
    await tabTo(page, dots.nth(1));
    await page.keyboard.press("Enter");
    await expect(dots.nth(1)).toHaveAttribute("aria-pressed", "true");
    await expect(row(seed[1].id)).toHaveAttribute("aria-pressed", "true");
    await expect(card).toHaveText(seed[1].name);
    await tabTo(page, row(seed[3].id));
    await page.keyboard.press("Space");
    await expect(row(seed[3].id)).toHaveAttribute("aria-pressed", "true");
    await expect(dots.nth(3)).toHaveAttribute("aria-pressed", "true");
    await expect(row(seed[1].id)).toHaveAttribute("aria-pressed", "false");
    await expect(card).toHaveText(seed[3].name);
    await tabTo(page, link);
    await page.keyboard.press("Enter");
    await expect(page).toHaveURL(`/${locale}/shelter/${seed[3].id}`);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(seed[3].name);
  });
}
