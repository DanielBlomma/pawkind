import { expect, type Page } from "@playwright/test";

import { test } from "../../consoleErrors";
import { seeAllCards } from "../../seeAll";

// B-25 K3: start the images on E2E_PORT_BASE (web) and +1 (API) first. Run with --no-deps.
const text = {
  en: { notice: "All payments are simulated.", confirm: "Confirm simulated donation", sim: "Simulated", pay: "Payment" },
  ms: { notice: "Semua bayaran ialah simulasi.", confirm: "Sahkan derma simulasi", sim: "Simulasi", pay: "Pembayaran" },
};
const shot = (page: Page, name: string) => page.screenshot({ path: `../../.orkestern/bevis/${name}.png`, fullPage: true });

for (const locale of ["en", "ms"] as const) {
  for (const width of [1280, 390]) {
    test(`${locale} ${width}: Discover, campaign and receipt show Demo and Simulated`, async ({ page }) => {
      const t = text[locale];
      await page.setViewportSize({ width, height: 900 });
      await page.goto(`/${locale}`);
      await seeAllCards(page);
      const cards = page.locator(".browse-card");
      await expect(cards.first()).toBeVisible();
      for (const card of await cards.all()) await expect(card.locator(".demo-label:visible")).toHaveText("Demo");
      await expect(page.getByRole("contentinfo")).toContainText(t.notice);
      await shot(page, `k3-${locale}-discover-${width}`);

      const milo = `/${locale}/campaigns/milo-vaccines`;
      await page.goto(milo);
      await expect(page.locator(".demo-label:visible")).toHaveText("Demo");
      await expect(page.getByRole("contentinfo")).toContainText(t.notice);
      await shot(page, `k3-${locale}-campaign-${width}`);

      await page.goto(`${milo}/donate/review?amount=20`);
      await page.getByRole("button", { name: t.confirm }).click();
      await expect(page).toHaveURL(/\/donate\/receipt\?ref=/);
      await expect(page.locator(".donate-notice")).toContainText(t.sim);
      await expect(page.locator(".donate-summary")).toContainText(`${t.pay}${t.sim}`);
      await shot(page, locale === "en" ? `k3-${width}` : `k3-ms-receipt-${width}`);
    });
  }
}
