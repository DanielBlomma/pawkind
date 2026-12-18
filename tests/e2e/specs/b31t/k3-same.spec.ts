import { expect, type Page } from "@playwright/test";

import { proof } from "../b12t-proof";
import { locales } from "../b31/texts";
import { consoleErrors, test } from "../consoleErrors";
import { apiCampaigns, type Campaign, type Locale } from "./data";
import { cards, choose } from "./page";

// B-31 K3: the same ranking after a reload, in a new context, after a change of the filter, with "1,000" or
// "1000", and in en and ms (#2579).
const inputs: [string, string[], string[]][] = [
  ["", ["400"], ["max-sterilisation", "oyen-sterilisation", "milo-vaccines"]],
  ["medical", ["1,000", "1000"], ["milo-vaccines", "rimau-eye-treatment", "bella-leg-surgery"]],
];

async function ranking(page: Page, locale: Locale, list: Campaign[], cause: string, amount: string) {
  await choose(page, locale, cause, amount);
  return (await cards(page, locale)).map((card) => list.find((c) => c.name[locale] === card.name)?.id);
}

for (const locale of locales) {
  test(`B-31 K3 /${locale}: the same input gives the same ranking each time`, async ({ page, browser, request }) => {
    const list = await apiCampaigns(request);
    const other = await (await browser.newContext()).newPage();
    const otherErrors = consoleErrors(other);
    for (const [cause, amounts, ids] of inputs) {
      for (const amount of amounts) {
        await page.goto(`/${locale}/sponsors`);
        await expect.poll(() => ranking(page, locale, list, cause, amount)).toEqual(ids);
        await page.reload();
        await expect.poll(() => ranking(page, locale, list, cause, amount)).toEqual(ids);
        await choose(page, locale, "rescue", amount);
        await expect.poll(() => ranking(page, locale, list, cause, amount)).toEqual(ids);
        await other.goto(`/${locale}/sponsors`);
        await expect.poll(() => ranking(other, locale, list, cause, amount)).toEqual(ids);
      }
    }
    await proof(page, locale === "en" ? "k3" : "k3-ms");
    expect(otherErrors()).toEqual([]);
  });
}
