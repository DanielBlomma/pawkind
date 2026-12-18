import { expect } from "@playwright/test";

import { cases, demoRow, expectCard, seed, shot, simRow } from "../../b52t/dash";
import { progressText } from "../../campaignText";
import { test } from "../../consoleErrors";
import { apiCampaign } from "../b54t/api";
import { donate } from "../b54t/donate";
import { deleteTestDonations } from "../db";

// B-52 criterion 2, edge cases: the campaign with no donations gets RM 10,000 and then RM 5, and lists them newest
// first. A donation to Bella of another shelter changes no row and no raised amount of the dashboard.
test.beforeEach(() => deleteTestDonations());

for (const { locale, width } of cases) {
  test(`B-52 k2 /${locale} ${width}: the empty campaign lists two new donations newest first`, async ({ page, request }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto(`/${locale}/shelters/demo`);
    await expectCard(page, locale, "putih-food", [], 0);
    const putih = await apiCampaign(request, "putih-food");
    await donate(page, locale, putih, "10000");
    await donate(page, locale, putih, "5");
    await donate(page, locale, await apiCampaign(request, "bella-leg-surgery"), "50");
    await page.goto(`/${locale}/campaigns/putih-food`);
    await expect(page.getByRole("main").locator(".campaign-progress-text")).toHaveText(progressText(locale, 10_005, 600));
    await page.goto(`/${locale}/shelters/demo`);
    await expectCard(page, locale, "putih-food", [simRow(locale, 5), simRow(locale, 10_000)], 10_005);
    for (const id of ["milo-vaccines", "max-sterilisation"]) {
      const raised = seed[id].reduce((total, [, amount]) => total + amount, 0);
      await expectCard(page, locale, id, seed[id].map((row) => demoRow(locale, row)), raised);
    }
    await shot(page, "k2", locale, width);
  });
}
