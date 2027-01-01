import { expect } from "@playwright/test";

import { expectSeen } from "../../axeStates/seen";
import { seeAllCards } from "../../seeAll";
import { expectLabel, expectNoScroll, picture, views } from "../look";
import { test } from "../member";
import { noModelApi, read } from "../modelApi";

// B-237 criterion 2: on Discover, only the age changes the label of animals of the same species. Each campaign shows,
// in the creation sequence, which is the sequence of the API with no model.
for (const { width, locale } of views) {
  test(`/${locale} at ${width}: each card has the label of its age, and no card moves`, async ({ page, ages }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto(`/${locale}`);
    await seeAllCards(page);
    const ids = (await read(page.request, `${noModelApi}/campaigns?locale=${locale}`)).map(({ id }: { id: string }) => id);
    expect(ids.slice(-ages.campaigns.length)).toEqual(ages.campaigns.map(({ id }) => id));
    expect(ids).toHaveLength(8 + ages.campaigns.length);
    const cards = page.locator("li.browse-card");
    await expect(cards).toHaveCount(ids.length);
    expect(await cards.evaluateAll((all) => all.map((card) => card.getAttribute("data-campaign")))).toEqual(ids);
    for (const { id, title, label } of ages.campaigns) {
      const card = page.locator(`li.browse-card[data-campaign="${id}"]`);
      await expectSeen(card.getByRole("heading", { name: title, exact: true }));
      await expectLabel(card, locale, label, title);
    }
    await expectNoScroll(page);
    // The picture shows the first six cases: a clear age, no age and an unclear age, for a dog and for a cat.
    const top = page.locator(`li.browse-card[data-campaign="${ages.campaigns[0].id}"]`);
    await picture(page, `k2${locale === "en" ? "" : "-ms"}-${width}`, top, width === 390 ? 3700 : 1900);
  });
}
