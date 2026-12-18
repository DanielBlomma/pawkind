import { expect } from "@playwright/test";

import { test } from "../../consoleErrors";
import { confirm20, storedReceipts, text } from "./helpers";

for (const locale of ["en", "ms"] as const) {
  test(`/${locale} Follow is a toggle that stays after a reload, and a second push stops it`, async ({ page }) => {
    await confirm20(page, locale);
    const t = text[locale];
    const status = page.locator(".donate-follow").getByRole("status");

    await page.getByRole("button", { name: t.follow }).click();
    const following = page.getByRole("button", { name: t.following });
    await expect(following).toHaveAttribute("aria-pressed", "true");
    await expect(status).toHaveText(t.followingText);
    expect(await page.evaluate(() => localStorage.getItem("pawkind-follows"))).toBe('["milo"]');

    await page.reload();
    await expect(following).toHaveAttribute("aria-pressed", "true");
    await following.click();
    await expect(page.getByRole("button", { name: t.follow })).toHaveAttribute("aria-pressed", "false");
    await expect(status).toHaveText("");
    expect(await page.evaluate(() => localStorage.getItem("pawkind-follows"))).toBe("[]");
    expect(await storedReceipts(page)).toHaveLength(1);
  });
}
