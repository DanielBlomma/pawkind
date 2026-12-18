import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

import { dashboardCampaigns } from "../../../apps/web/lib/shelterDashboard";
import { locales } from "./b12t";
import { saveSettings, settingModes } from "./pages";

/** B-12 criterion 5 for the dashboard at 320 CSS px. A published card has its name link and "Write update" (B-14). */
for (const locale of locales) {
  for (const mode of settingModes) {
    test(`${locale}: at 320 CSS px the dashboard has no horizontal scroll, all cards show and links are 44×44 or more (${mode.name})`, async ({ page }) => {
      await saveSettings(page, mode.storage);
      await page.setViewportSize({ width: 320, height: 640 });
      await page.goto(`/${locale}/shelters/demo`);
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);

      const cards = page.locator("main li");
      for (let index = 0; index < dashboardCampaigns.length; index++) {
        const box = await cards.nth(index).boundingBox();
        expect(box!.x).toBeGreaterThanOrEqual(0);
        expect(box!.x + box!.width).toBeLessThanOrEqual(320);
      }
      const published = dashboardCampaigns.filter((campaign) => campaign.status === "published").length;
      await expect(page.locator("main li h3 a")).toHaveCount(published);
      const links = page.locator("main li a");
      await expect(links).toHaveCount(published * 2);
      for (const link of await links.all()) {
        const box = await link.boundingBox();
        expect(box!.height).toBeGreaterThanOrEqual(44);
        expect(box!.width).toBeGreaterThanOrEqual(44);
      }

      const results = await new AxeBuilder({ page }).analyze();
      const serious = results.violations.filter((violation) => ["critical", "serious"].includes(violation.impact ?? ""));
      expect(serious).toEqual([]);
    });
  }
}
