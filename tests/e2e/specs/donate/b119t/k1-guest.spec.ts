import { expect } from "@playwright/test";

import { messages } from "../../campaignText";
import { test } from "../../consoleErrors";
import { recordsWithId } from "../db";
import { rm } from "../receipt/helpers";
import { guestDonation } from "./guest";
import { shot } from "./shot";

// B-119 K1: a guest donates with the same steps as on main: 5 pages, 4 pushes, no login and no account field.
for (const width of [1280, 390]) {
  for (const locale of ["en", "ms"] as const) {
    test(`${locale} ${width}: a guest donates with the same steps as before B-119`, async ({ page }) => {
      const t = messages(locale).Donate;
      await page.setViewportSize({ width, height: 900 });
      const reference = await guestDonation(page, locale);
      await expect(page.locator(".donate-summary")).toContainText(reference);
      await expect(page.locator(".donate-summary")).toContainText(rm("20"));
      expect(recordsWithId(reference)).toEqual([{ reference, campaignId: "milo-vaccines", amount: 20, method: "duitnow_qr" }]);
      const next = page.locator(".donate-next");
      await expect(next.getByRole("button", { name: t.follow })).toBeVisible();
      await expect(next.getByRole("link", { name: t.sponsor })).toBeVisible();
      await expect(next.getByRole("button", { name: t.copyLink })).toBeVisible();
      if (locale === "en") await shot(page, `k1-${width}`);
    });
  }
}
