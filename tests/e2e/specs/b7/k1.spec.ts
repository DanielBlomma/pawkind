import { expect } from "@playwright/test";

import { campaignViews } from "../../../../apps/web/lib/campaigns";
import { progressText } from "../campaignText";
import { test } from "../consoleErrors";
import { proof } from "../proofSteps";
import { cards, locales, widths } from "./steps";

// K1: the cards with name, purpose, target, progress as text and a Demo label.
for (const width of widths) {
  for (const locale of locales) {
    test(`K1 /${locale} at ${width} CSS px shows each campaign as a card with all its facts`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      await page.goto(`/${locale}`);
      await expect(cards(page)).toHaveCount(campaignViews.length);
      for (const [index, { campaign }] of campaignViews.entries()) {
        const card = cards(page).nth(index);
        const link = card.getByRole("heading", { level: 2 }).getByRole("link");
        await expect(link).toHaveText(campaign.name[locale]);
        await expect(link).toHaveAttribute("href", `/${locale}/campaigns/${campaign.id}`);
        await expect(card.getByText(campaign.purpose[locale], { exact: true })).toBeVisible();
        await expect(card.getByText("Demo", { exact: true })).toBeVisible();
        await expect(card.getByText(progressText(locale, campaign.raised, campaign.target), { exact: true })).toBeVisible();
      }
      if (locale === "en") await proof(page, `k1-${width}`, cards(page).first());
    });
  }
}
