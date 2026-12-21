import { expect } from "@playwright/test";

import { apiURL } from "../b20t/api";
import { cards, chip, countText } from "../b7/steps";
import { messages } from "../campaignText";
import { test } from "../consoleErrors";

// B-96 criteria 2 and 4: each chip and All. The pressed chip, the count in the live region (the API count of that
// type of help), the first 4 cards, and "See all N campaigns" only when the list has more than 4 campaigns.
const causes = ["medical", "food", "sterilisation", "rescue", ""];

for (const locale of ["en", "ms"] as const) {
  test(`/${locale}: each chip shows its list, its count and at most 4 cards`, async ({ page, request }) => {
    const all: { cause: string }[] = await (await request.get(`${apiURL}/campaigns`)).json();
    const t = messages(locale);
    await page.goto(`/${locale}`);
    for (const cause of causes) {
      const count = all.filter((campaign) => !cause || campaign.cause === cause).length;
      await chip(page, locale, cause).click();
      await expect(chip(page, locale, cause)).toHaveAttribute("aria-pressed", "true");
      await expect(page.locator(".browse-chips [aria-pressed=true]")).toHaveCount(1);
      await expect(page.getByRole("status")).toHaveText(countText(locale, count, cause));
      await expect(cards(page)).toHaveCount(Math.min(count, 4));
      const seeAll = page.getByRole("button", { name: t.Browse.seeAll.replace("{count}", String(count)) });
      await expect(seeAll).toHaveCount(count > 4 ? 1 : 0);
      if (count > 4) await expect(seeAll).toBeEnabled();
    }
  });
}
