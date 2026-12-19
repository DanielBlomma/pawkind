import { expect } from "@playwright/test";

import { campaignViews, causeValues } from "../../../../apps/web/lib/campaigns";
import { proof } from "../b12t-proof";
import { allIds, cards, chip, expectList, locales } from "../b7/steps";
import { messages } from "../campaignText";
import { test } from "../consoleErrors";

// K2 (B-59): a chip shows only the campaigns with its type of help; the selected chip has a check mark, not only a colour.
const idsOf = (cause: string) => campaignViews.filter((view) => view.campaign.cause === cause).map((view) => view.campaign.id);

for (const locale of locales) {
  test(`K2 /${locale} each chip shows only its type of help, and All shows all again`, async ({ page }) => {
    const text = messages(locale);
    await page.goto(`/${locale}`);
    await expectList(page, locale, allIds);
    const chips = page.getByRole("group", { name: text.Browse.causeLabel }).getByRole("button");
    for (const cause of causeValues) {
      await chip(page, locale, cause).click();
      await expectList(page, locale, idsOf(cause));
      for (const card of await cards(page).all()) await expect(card).toContainText(text.Causes[cause]);
      // The selected state: aria-pressed and a visible check mark on this chip only.
      await expect(chip(page, locale, cause)).toHaveAttribute("aria-pressed", "true");
      await expect(chip(page, locale, cause).getByText("✓")).toBeVisible();
      await expect(chips.filter({ hasText: "✓" })).toHaveCount(1);
      await expect(chips.and(page.locator("[aria-pressed=true]"))).toHaveCount(1);
      if (locale === "en" && cause === "medical") await proof(page, "k2");
    }
    await chip(page, locale, "").click();
    await expectList(page, locale, allIds);
    await expect(chip(page, locale, "")).toHaveAttribute("aria-pressed", "true");
    await expect(chip(page, locale, "").getByText("✓")).toBeVisible();
    await expect(chips.filter({ hasText: "✓" })).toHaveCount(1);
  });
}
