import { expect } from "@playwright/test";

import { proof } from "../../b12t-proof";
import { seedAgain } from "../../b20t/db";
import { locales } from "../../b31/texts";
import { test } from "../../consoleErrors";
import { messages } from "../data";
import { cards, choose, listIds, section } from "../page";
import { sql } from "./sql";

// B-31 K1: no need is verified. Project "donations" runs one test at a time; the seed sets the data back.
test.describe.configure({ mode: "serial" });
test.beforeEach(seedAgain);
test.afterAll(seedAgain);

for (const locale of locales) {
  test(`B-31 K1 /${locale}: no campaign matches a rule, and the full list stays`, async ({ page }) => {
    sql("UPDATE campaigns SET verification = NULL");
    await page.goto(`/${locale}/sponsors`);
    await choose(page, locale, "", "50");
    await expect(section(page, locale)).toContainText(messages[locale].Sponsors.recommendedNone);
    expect(await cards(page, locale)).toEqual([]);
    expect(await listIds(page)).toHaveLength(7);
    await proof(page, locale === "en" ? "k1-none" : "k1-none-ms");
    await choose(page, locale, "", "100");
    const max = messages[locale].Sponsors.ruleAmount.replace("{amount}", "RM 90");
    await expect.poll(async () => (await cards(page, locale)).map((card) => card.rules)).toEqual([[max]]);
  });
}
