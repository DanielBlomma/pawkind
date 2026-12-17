import { expect } from "@playwright/test";

import { campaignViews } from "../../../../apps/web/lib/campaigns";
import { progressText } from "../campaignText";
import { test } from "../consoleErrors";
import { proof } from "../proofSteps";
import { cards, widths } from "./steps";

// K4: the progress shows as text and as a bar, and the bar is not the only signal.
for (const width of widths) {
  test(`K4 at ${width} CSS px each card shows the progress as text and as a bar with the same value`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/en");
    for (const [index, { campaign }] of campaignViews.entries()) {
      const card = cards(page).nth(index);
      await expect(card.getByText(progressText("en", campaign.raised, campaign.target), { exact: true })).toBeVisible();
      const bar = card.locator(".campaign-bar");
      await expect(bar).toBeVisible();
      await expect(bar).toHaveAttribute("aria-hidden", "true");
      const { content, fill } = await bar.evaluate((element) => ({
        content: element.clientWidth,
        fill: element.firstElementChild!.getBoundingClientRect().width,
      }));
      expect(content, campaign.id).toBeGreaterThan(0);
      expect(Math.abs(fill - (content * Math.min(campaign.raised / campaign.target, 1))), campaign.id).toBeLessThanOrEqual(1);
    }
    // Putih has 0% and Coco has 100%: the text gives the value also when the bar is empty or full.
    await expect(page.getByText("RM 0 raised of RM 600 (0%)", { exact: true })).toBeVisible();
    await expect(page.getByText("RM 400 raised of RM 400 (100%)", { exact: true })).toBeVisible();
    await proof(page, `k4-${width}`, cards(page).nth(4));
  });
}
