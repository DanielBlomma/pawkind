import { expect } from "@playwright/test";

import { proof } from "../b12t-proof";
import { api } from "../b62t/api";
import { cards, countText, status } from "../b7/steps";
import { test } from "../consoleErrors";
import { seeAllCards } from "../seeAll";
import { openIds } from "./rabbit";

/** B-77 K3: the demo has the same 8 open campaigns as before B-77, in the API and on Discover. */
test("K3 the API gives the same 8 open campaigns as before B-77", async ({ request }) => {
  const list = await request.get(`${api}/campaigns`);
  expect(list.status()).toBe(200);
  expect((await list.json()).map((card: { id: string }) => card.id)).toEqual(openIds);
});

for (const locale of ["en", "ms"] as const) {
  test(`K3 /${locale}: Discover lists the 8 open campaigns`, async ({ page }) => {
    await page.goto(`/${locale}`);
    await expect(status(page)).toHaveText(countText(locale, openIds.length));
    await seeAllCards(page);
    await expect(cards(page)).toHaveCount(openIds.length);
    const links = cards(page).locator(`a[href^="/${locale}/campaigns/"]`);
    const ids = await links.evaluateAll((items) => [...new Set(items.map((item) => item.getAttribute("href")!.split("/").pop()!))]);
    expect(ids).toEqual(openIds);
    if (locale === "en") {
      await cards(page).first().scrollIntoViewIfNeeded();
      await proof(page, "k3");
    }
  });
}
