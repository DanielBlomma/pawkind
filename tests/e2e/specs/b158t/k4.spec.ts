import { expect } from "@playwright/test";

import { pictures } from "../b22t/picture";
import { apiPage, locales } from "../b75/shelter";
import { test } from "../consoleErrors";
import { expectSeen } from "./seen";

// plan-b158 criterion 4 (read only): the B-75 shelter page of main still shows its campaign cards with the labels of
// Discover (lib/shelterPage/labelled.ts after the merge), in en and ms.
for (const locale of locales) {
  test(`/${locale}: the shelter page has the cards and the labels of Discover`, async ({ page, request }) => {
    const data = await apiPage(request, "paws-haven-kl");
    expect(data.campaigns.length).toBeGreaterThan(0);
    await page.goto(`/${locale}`);
    await expect(page.locator(".browse-list")).toHaveAttribute("data-hydrated", "true");
    if (await page.locator(".list-see-all").count()) await page.locator(".list-see-all").click();
    const labelsOf = (id: string) => page.locator(`li.browse-card[data-campaign="${id}"] .card-labels`).innerText();
    const expected = [];
    for (const { id } of data.campaigns) expected.push(await labelsOf(id));
    const own = data.campaigns.map(({ id }) => `li.browse-card[data-campaign="${id}"] .campaign-label`).join(", ");
    expect(await page.locator(own).count()).toBeGreaterThan(0);
    expect((await page.goto(`/${locale}/shelter/paws-haven-kl`))?.status()).toBe(200);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(data.name);
    const cards = page.locator("#campaigns .browse-card");
    await expect(cards.locator(".card-title")).toHaveText(data.campaigns.map((c) => c.name[locale]));
    for (const [i, { id }] of data.campaigns.entries()) expect(await labelsOf(id), id).toBe(expected[i]);
    await expectSeen(cards.locator(".campaign-label"));
    if (locale === "ms") await pictures(page, "k4");
  });
}
