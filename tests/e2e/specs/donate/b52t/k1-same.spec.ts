import { expect } from "@playwright/test";

import { cases, demoRow, expectCard, seed, shot, simRow } from "../../b52t/dash";
import { progressText } from "../../campaignText";
import { test } from "../../consoleErrors";
import { apiCampaign } from "../b54t/api";
import { donate } from "../b54t/donate";
import { deleteTestDonations } from "../db";

const id = "max-sterilisation";

// B-52 criterion 1: after each of two simulated donations in sequence (RM 7, then the maximum RM 10,000), the campaign
// page, the API and the dashboard show the same raised amount. The new rows are first and Simulated.
test.beforeEach(() => deleteTestDonations());

for (const { locale, width } of cases) {
  test(`B-52 k1 /${locale} ${width}: after each donation the dashboard shows the raised amount of the campaign page`, async ({
    page,
    request,
  }) => {
    await page.setViewportSize({ width, height: 900 });
    const max = await apiCampaign(request, id);
    let raised = 210;
    expect(max.raised).toBe(raised);
    for (const amount of [7, 10_000]) {
      await donate(page, locale, max, String(amount));
      raised += amount;
      await page.goto(`/${locale}/campaigns/${id}`);
      await expect(page.getByRole("main").locator(".campaign-progress-text")).toHaveText(progressText(locale, raised, 300));
      if (amount === 10_000) await shot(page, "k1-page", locale, width);
      expect((await apiCampaign(request, id)).raised).toBe(raised);
      await page.goto(`/${locale}/shelters/demo`);
      const rows = [...(amount === 10_000 ? [simRow(locale, 10_000)] : []), simRow(locale, 7)];
      await expectCard(page, locale, id, [...rows, ...seed[id].map((row) => demoRow(locale, row))], raised);
    }
    await shot(page, "k1", locale, width);
  });
}
