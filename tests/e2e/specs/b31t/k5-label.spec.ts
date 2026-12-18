import { expect } from "@playwright/test";

import { proof } from "../b12t-proof";
import { locales, texts, uuid } from "../b31/texts";
import { test } from "../consoleErrors";
import { apiCampaigns, money } from "./data";

// B-31 K5: after a sponsorship that the API records, the impact view keeps "Illustrative – not verified impact",
// with the amount per campaign and the public progress of the API.
for (const locale of locales) {
  test(`B-31 K5 /${locale}: the impact view keeps the label for illustrative data`, async ({ page, request }) => {
    const t = texts[locale];
    const milo = (await apiCampaigns(request)).find((c) => c.id === "milo-vaccines")!;
    await page.goto(`/${locale}/sponsors/review?campaigns=milo-vaccines,lucky-rescue&amount=500`);
    await page.getByRole("button", { name: t.confirm }).click();
    await expect(page).toHaveURL(new RegExp(`/sponsors/confirmation\\?ref=${uuid}$`));
    await page.getByRole("link", { name: t.openDashboard }).click();

    await expect(page.getByRole("heading", { level: 1 })).toHaveText(t.dashboardTitle);
    await expect(page.getByText(t.illustrativeLabel, { exact: true })).toBeVisible();
    const cards = page.getByRole("main").getByRole("listitem");
    await expect(cards).toHaveCount(2);
    await expect(cards.first()).toContainText(milo.name[locale]);
    await expect(cards.first()).toContainText(money(250, locale));
    await expect(cards.first()).toContainText(money(milo.raised, locale));
    await proof(page, locale === "en" ? "k5" : "k5-ms");
  });
}
