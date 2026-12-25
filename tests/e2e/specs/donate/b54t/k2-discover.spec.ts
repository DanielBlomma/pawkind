import { expect } from "@playwright/test";

import { formatMoney } from "../../../../../apps/web/lib/money";
import { proof } from "../../b12t-proof";
import { cardAmountText } from "../../campaignText";
import { test } from "../../consoleErrors";
import { seeAllCards } from "../../seeAll";
import { apiCampaign, apiCampaigns } from "./api";
import { donate } from "./donate";
import { locales, texts } from "./texts";

// Criterion 2: after a donation to Milo (the animal of the old Demo box), each amount on Discover is the API amount.
for (const locale of locales) {
  test(`B-54 k2 /${locale}: after a donation, Discover shows only the API amounts`, async ({ page, request }) => {
    const t = texts[locale];
    await donate(page, locale, await apiCampaign(request, "milo-vaccines"), "5");
    const list = await apiCampaigns(request);

    await page.goto(`/${locale}`);
    const main = page.getByRole("main");
    await seeAllCards(page);
    await expect(page.locator(".browse-list > li")).toHaveCount(list.length);
    for (const c of list) {
      const card = page.locator(".browse-list > li").filter({ hasText: c.name[locale] });
      await expect(card.locator(".card-amount")).toHaveText(cardAmountText(locale, c.raised, c.target));
    }
    // Chapter 02 (B-96) shows the API amounts of Milo.
    const milo = list.find((c) => c.id === "milo-vaccines")!;
    const amount = main.locator("[data-pk-mask=featured-amount] b");
    await expect(amount).toHaveText(formatMoney(milo.raised, locale));
    await expect(amount.locator("+ span")).toContainText(formatMoney(milo.target, locale));
    // The only amounts on the page are the raised amount and the target of each card and of Chapter 02.
    expect((await main.innerText()).match(/RM\s*\d/g)).toHaveLength(2 * list.length + 2);
    await expect(main).not.toContainText(t.oldRaised);
    await proof(page, locale === "en" ? "k2" : "k2-ms");
  });
}
