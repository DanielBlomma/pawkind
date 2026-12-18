import { expect } from "@playwright/test";

import { proof } from "../b12t-proof";
import { locales } from "../b31/texts";
import { test } from "../consoleErrors";
import { apiCampaigns, eligible, messages } from "./data";
import { expectedCards } from "./expected";
import { cards, choose, listIds } from "./page";

// B-31 K2: with the recommendations, the full list has each open campaign of the API, also the recommended ones.
// A sponsor selects a campaign that is not recommended with its checkbox only.
for (const locale of locales) {
  test(`B-31 K2 /${locale}: all eligible campaigns are available without the recommendations`, async ({ page, request }) => {
    const list = await apiCampaigns(request);
    expect(list.filter((c) => c.raised >= c.target).map((c) => c.id)).toEqual(["coco-food"]);
    await page.goto(`/${locale}/sponsors`);
    for (const cause of ["", "medical", "food", "rescue", "sterilisation"]) {
      await choose(page, locale, cause, "400");
      const recommended = expectedCards(list, locale, cause, 400).map((card) => card.name);
      await expect.poll(async () => (await cards(page, locale)).map((card) => card.name)).toEqual(recommended);
      expect(await listIds(page)).toEqual(eligible(list, cause).map((c) => c.id));
      for (const name of recommended) await expect(page.getByRole("checkbox", { name, exact: true })).toHaveCount(1);
    }

    await choose(page, locale, "", "400");
    const shown = (await cards(page, locale)).map((card) => card.name);
    const other = eligible(list, "").find((c) => !shown.includes(c.name[locale]))!;
    await page.getByRole("checkbox", { name: other.name[locale], exact: true }).check();
    await proof(page, locale === "en" ? "k2" : "k2-ms");
    await page.getByRole("button", { name: messages[locale].Donate.continue }).click();
    await expect(page).toHaveURL(`/${locale}/sponsors/review?campaigns=${other.id}&amount=400`);
    await expect(page.getByText(other.name[locale])).toBeVisible();
  });
}
