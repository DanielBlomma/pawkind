import { expect } from "@playwright/test";

import { proof } from "../b12t-proof";
import { locales } from "../b31/texts";
import { test } from "../consoleErrors";
import { apiCampaigns } from "./data";
import { expectedCards } from "./expected";
import { cards, choose } from "./page";

// B-31 K1: each recommendation shows "Why this campaign" and exactly the rules that match the data of the API.
// The amount column is the valid amount of the text, else null (below RM 100, above RM 50,000 or empty).
const inputs: [string, string, number | null][] = [
  ["", "", null],
  ["", "100", 100],
  ["", "1000", 1000],
  ["medical", "", null],
  ["medical", "400", 400],
  ["medical", "380", 380],
  ["food", "1,000", 1000],
  ["rescue", "50", null],
  ["sterilisation", "60000", null],
  ["sterilisation", "100", 100],
];

for (const locale of locales) {
  test(`B-31 K1 /${locale}: each recommendation shows the rules that selected it, and no other rule`, async ({ page, request }) => {
    const list = await apiCampaigns(request);
    await page.goto(`/${locale}/sponsors`);
    for (const [cause, text, amount] of inputs) {
      await choose(page, locale, cause, text);
      const expected = expectedCards(list, locale, cause, amount);
      expect(expected.length).toBeGreaterThan(0);
      await expect.poll(() => cards(page, locale), `${cause} ${text}`).toEqual(expected);
    }
    await choose(page, locale, "medical", "400");
    await expect.poll(() => cards(page, locale)).toEqual(expectedCards(list, locale, "medical", 400));
    await proof(page, locale === "en" ? "k1" : "k1-ms");
  });
}
