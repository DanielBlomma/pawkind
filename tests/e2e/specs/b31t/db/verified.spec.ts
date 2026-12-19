import { expect } from "@playwright/test";

import { proof } from "../../b12t-proof";
import { seedAgain } from "../../b20t/db";
import { locales } from "../../b31/texts";
import { test } from "../../consoleErrors";
import { apiCampaigns, messages } from "../data";
import { ruleText } from "../expected";
import { cards, choose } from "../page";
import { sql } from "./sql";

// B-31 K1: a need that is not verified. Project "donations" runs one test at a time; the seed sets the data back.
test.describe.configure({ mode: "serial" });
test.beforeEach(seedAgain);
test.afterAll(seedAgain);

for (const locale of locales) {
  test(`B-31 K1 /${locale}: a verified need ranks first, and a card without verification has no verified rule`, async ({ page, request }) => {
    sql("UPDATE campaigns SET verification = NULL WHERE slug IN ('milo-vaccines', 'rimau-eye-treatment')");
    const list = await apiCampaigns(request);
    const [milo, bella, rimau] = ["milo-vaccines", "bella-leg-surgery", "rimau-eye-treatment"].map((id) => list.find((c) => c.id === id)!);
    expect([milo.verified, bella.verified, rimau.verified]).toEqual([false, true, false]);
    await page.goto(`/${locale}/sponsors`);
    await choose(page, locale, "medical", "400");
    const why = messages[locale].Sponsors.whyTitle;
    await expect.poll(() => cards(page, locale)).toEqual([
      { name: bella.name[locale], why, rules: [ruleText(bella, "cause", locale), ruleText(bella, "verified", locale)] },
      { name: milo.name[locale], why, rules: [ruleText(milo, "cause", locale), ruleText(milo, "amount", locale)] },
      { name: rimau.name[locale], why, rules: [ruleText(rimau, "cause", locale)] },
    ]);
    await proof(page, locale === "en" ? "k1-db" : "k1-db-ms");
  });
}
