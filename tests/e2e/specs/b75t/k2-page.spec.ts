import { expect } from "@playwright/test";

import { expectCards } from "../b75/cards";
import { apiPage, locales } from "../b75/shelter";
import { seed } from "../b75map/map";
import { test } from "../consoleErrors";
import { getJson, type Card } from "./api";
import { expectHero, expectTeam } from "./page";
import { pictures } from "./proof";

// B-75 criterion 2: each approved demo shelter has a public page with name, place, photo, about text, team and the
// published campaigns (the same campaigns as the public list of the API).
for (const locale of locales) {
  test(`/${locale}: the page of each approved demo shelter shows all its parts`, async ({ page, request }) => {
    const cards = await getJson<Card[]>(request, "/campaigns");
    for (const { id } of seed) {
      const data = await apiPage(request, id);
      expect(data.team.length, id).toBeGreaterThan(0);
      const open = cards.filter((card) => card.shelter.id === id).map((card) => card.id);
      expect(data.campaigns.map((campaign) => campaign.id), id).toEqual(open);
      const answer = await page.goto(`/${locale}/shelter/${id}`);
      expect(answer?.status()).toBe(200);
      await expectHero(page, locale, data);
      await expectTeam(page, data);
      await expectCards(page.getByRole("main"), data, locale);
    }
    // The seed draft (Tompok) and the campaign in review (Gebu) of Paws Haven KL are not on its page.
    await page.goto(`/${locale}/shelter/paws-haven-kl`);
    await expect(page.getByRole("main").getByText(/Tompok|Gebu/)).toHaveCount(0);
    if (locale === "en") await pictures(page, "k2");
  });
}
