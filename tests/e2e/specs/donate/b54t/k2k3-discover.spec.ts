import { expect } from "@playwright/test";

import { proof } from "../../b12t-proof";
import { progressText } from "../../campaignText";
import { test } from "../../consoleErrors";
import { allRecords } from "../b21t/count";
import { apiCampaign, apiCampaigns } from "./api";
import { donate } from "./donate";
import { locales, texts } from "./texts";

// Criteria 2 and 3: after a donation to Milo (the animal of the old Demo box), each amount on Discover is the API
// amount, and no button on Discover gives a donation that the API does not record.
for (const locale of locales) {
  test(`B-54 k2 k3 /${locale}: Discover shows only API amounts, and its buttons record no donation`, async ({ page, request }) => {
    const t = texts[locale];
    await donate(page, locale, await apiCampaign(request, "milo-vaccines"), "5");
    const list = await apiCampaigns(request);
    const records = allRecords();

    await page.goto(`/${locale}`);
    const main = page.getByRole("main");
    await expect(page.locator(".browse-list > li")).toHaveCount(list.length);
    for (const c of list) {
      const card = page.locator(".browse-list > li").filter({ hasText: c.name[locale] });
      await expect(card.locator(".campaign-progress-text")).toHaveText(progressText(locale, c.raised, c.target));
    }
    // The only amounts on the page are the raised amount and the target of each card.
    expect((await main.innerText()).match(/RM\s*\d/g)).toHaveLength(2 * list.length);
    await expect(main).not.toContainText(t.oldRaised);
    await proof(page, locale === "en" ? "k2" : "k2-ms");

    for (const button of await page.getByRole("button").all()) {
      if (await button.isEnabled()) await button.click();
    }
    await expect(main).not.toContainText(t.oldResult);
    expect(allRecords()).toBe(records);
    await proof(page, locale === "en" ? "k3" : "k3-ms");
  });
}
