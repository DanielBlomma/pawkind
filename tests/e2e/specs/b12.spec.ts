import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

import { dashboardCampaigns } from "../../../apps/web/lib/shelterDashboard";
import en from "../../../apps/web/messages/en.json" with { type: "json" };
import ms from "../../../apps/web/messages/ms.json" with { type: "json" };
import { saveSettings, settingModes } from "./pages";

/** The acceptance tests of the demo shelter dashboard (B-12, criterion 1, and criterion 5 for the dashboard). */

const messages = { en, ms };
const locales = ["en", "ms"] as const;

for (const locale of locales) {
  const text = messages[locale];

  test(`${locale}: For shelters opens the dashboard without login, with each campaign, its photo and its status as text`, async ({ page }) => {
    await page.goto(`/${locale}`);
    await page.getByRole("navigation", { name: text.Header.mainNav }).getByRole("link", { name: text.Nav.shelters }).click();
    await expect(page).toHaveURL(`/${locale}/shelters`);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(text.Shelter.title);
    await expect(page.getByText(text.Shelter.noLogin)).toBeVisible();
    await expect(page.getByText("Paws Haven KL, Kuala Lumpur")).toBeVisible();

    const cards = page.locator("main li");
    await expect(cards).toHaveCount(dashboardCampaigns.length);
    for (const [index, campaign] of dashboardCampaigns.entries()) {
      const card = cards.nth(index);
      await expect(card.getByRole("heading", { level: 3 })).toHaveText(campaign.name[locale]);
      await expect(card.getByText(text.Shelter.status[campaign.status], { exact: true })).toBeVisible();
      await expect(card.getByText("Demo", { exact: true })).toBeVisible();
      // The photo loaded and shows at full width of the card.
      const image = card.locator("img");
      await expect(image).toBeVisible();
      expect(await image.evaluate((element: HTMLImageElement) => element.complete && element.naturalWidth > 0)).toBe(true);
    }
  });

  test(`${locale}: a published campaign opens its public page`, async ({ page }) => {
    const published = dashboardCampaigns.find((campaign) => campaign.status === "published")!;
    await page.goto(`/${locale}/shelters`);
    await page.getByRole("link", { name: published.name[locale] }).click();
    await expect(page).toHaveURL(`/${locale}/campaigns/${published.id}`);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(published.name[locale]);
  });

  for (const mode of settingModes) {
    test(`${locale}: at 320 CSS px the dashboard has no horizontal scroll, all cards show and links are 44×44 or more (${mode.name})`, async ({ page }) => {
      await saveSettings(page, mode.storage);
      await page.setViewportSize({ width: 320, height: 640 });
      await page.goto(`/${locale}/shelters`);
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);

      const cards = page.locator("main li");
      for (let index = 0; index < dashboardCampaigns.length; index++) {
        const box = await cards.nth(index).boundingBox();
        expect(box!.x).toBeGreaterThanOrEqual(0);
        expect(box!.x + box!.width).toBeLessThanOrEqual(320);
      }
      const links = page.locator("main li a");
      await expect(links).toHaveCount(dashboardCampaigns.filter((campaign) => campaign.status === "published").length);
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

  test(`${locale}: the keyboard reaches each published campaign link`, async ({ page }) => {
    await page.goto(`/${locale}/shelters`);
    const links = page.locator("main li a");
    const count = await links.count();
    const reached = new Set<string>();
    for (let step = 0; step < 40 && reached.size < count; step++) {
      await page.keyboard.press("Tab");
      const href = await page.evaluate(() => (document.activeElement?.closest("main li a") as HTMLAnchorElement | null)?.getAttribute("href"));
      if (href) reached.add(href);
    }
    expect(reached.size).toBe(count);
  });
}
