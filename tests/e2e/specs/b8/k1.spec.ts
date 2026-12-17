import { expect } from "@playwright/test";

import { campaignViews } from "../../../../apps/web/lib/campaigns";
import { formatMoney } from "../../../../apps/web/lib/money";
import { messages, progressText } from "../campaignText";
import { test } from "../consoleErrors";
import { locales } from "./steps";

// K1: the target, the raised amount, the purpose, the verification source and the progress as text.
for (const locale of locales) {
  test(`K1 /${locale} each campaign page shows its target, raised amount, purpose, source and progress as text`, async ({ page }) => {
    const t = messages(locale).Campaign;
    for (const { campaign } of campaignViews) {
      await page.goto(`/${locale}/campaigns/${campaign.id}`);
      const main = page.getByRole("main");
      await expect(main.getByText(campaign.purpose[locale], { exact: true })).toBeVisible();
      await expect(main.getByText(campaign.verification[locale], { exact: true })).toBeVisible();
      await expect(main.getByRole("term")).toHaveText([t.target, t.raised]);
      await expect(main.getByRole("definition")).toHaveText([formatMoney(campaign.target, locale), formatMoney(campaign.raised, locale)]);
      await expect(main.getByText(progressText(locale, campaign.raised, campaign.target), { exact: true })).toBeVisible();
      // The bar only repeats the text: it is hidden from screen readers and its fill gives the same value.
      const bar = main.locator(".campaign-bar");
      await expect(bar).toHaveAttribute("aria-hidden", "true");
      const ratio = await bar.evaluate((element) => {
        const fill = element.firstElementChild!.getBoundingClientRect().width;
        return fill / element.clientWidth;
      });
      expect(ratio, campaign.id).toBeCloseTo(Math.min(campaign.raised / campaign.target, 1), 1);
    }
  });
}
