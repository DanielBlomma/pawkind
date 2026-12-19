import { expect } from "@playwright/test";

import { seedAgain } from "../../b20t/db";
import { locales } from "../../b31/texts";
import { test } from "../../consoleErrors";
import { apiCampaigns, need } from "../data";
import { cards, choose } from "../page";
import { sql } from "./sql";

// B-31 K3: two campaigns with the same rules and the same remaining need (RM 90) rank by the campaign id, also when
// the API gives them in the other sequence. Project "donations" runs one test at a time; the seed sets the data back.
test.describe.configure({ mode: "serial" });
test.beforeEach(seedAgain);
test.afterAll(seedAgain);

for (const locale of locales) {
  test(`B-31 K3 /${locale}: the same remaining need ranks by the campaign id each time`, async ({ page, request }) => {
    sql("UPDATE campaigns SET target_amount = 165 WHERE slug = 'oyen-sterilisation'");
    const list = (await apiCampaigns(request)).filter((c) => c.cause === "sterilisation");
    expect(list.map((c) => [c.id, need(c)])).toEqual([["oyen-sterilisation", 90], ["max-sterilisation", 90]]);
    const names = [list[1].name[locale], list[0].name[locale]];
    await page.goto(`/${locale}/sponsors`);
    for (let i = 0; i < 3; i++) {
      await choose(page, locale, "sterilisation", "");
      await expect.poll(async () => (await cards(page, locale)).map((card) => card.name)).toEqual(names);
      await page.reload();
    }
  });
}
