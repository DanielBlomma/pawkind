import { expect } from "@playwright/test";

import { progressText } from "../campaignText";
import { test } from "../consoleErrors";
import { deleteTestDonations } from "../donate/db";
import { cases, demoRow, expectCard, seed, shot } from "./dash";

const targets: Record<string, number> = { "milo-vaccines": 500, "putih-food": 600, "max-sterilisation": 300 };

// B-52 criterion 2 with the seed data only: each published card lists its seed donations newest first, each as Demo,
// and an empty campaign says so. Raised is the sum of the rows and the same as on the campaign page.
test.beforeEach(() => deleteTestDonations());

for (const { locale, width } of cases) {
  test(`B-52 k2 /${locale} ${width}: the dashboard lists the seed donations as Demo, newest first`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    for (const [id, rows] of Object.entries(seed)) {
      const raised = rows.reduce((total, [, amount]) => total + amount, 0);
      await page.goto(`/${locale}/campaigns/${id}`);
      await expect(page.getByRole("main").locator(".campaign-progress-text")).toHaveText(
        progressText(locale, raised, targets[id]),
      );
      await page.goto(`/${locale}/shelters/demo`);
      await expectCard(page, locale, id, rows.map((row) => demoRow(locale, row)), raised);
    }
    await shot(page, "k2-seed", locale, width);
  });
}
