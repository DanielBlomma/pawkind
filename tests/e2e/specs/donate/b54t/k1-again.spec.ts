import { expect, type Page } from "@playwright/test";

import { downPort, startApiAgain } from "../../b20t/down";
import { test } from "../../consoleErrors";
import { apiCampaign, shown } from "./api";
import { dashboardCard, sponsorCard } from "./sponsor";
import { storeSponsorship } from "./stored";
import { locales, texts, type Locale } from "./texts";

// Criterion 1, error case: Try again on the sponsor pages shows the API amounts when the API answers again.
test.skip(!downPort, "Only for the API down run.");
test.describe.configure({ mode: "serial" });

/** The page shows the error. Then the API answers again, and the user pushes Try again. */
async function tryAgain(page: Page, locale: Locale, check: () => Promise<void>) {
  await expect(page.locator(".browse-count[role=status]")).toHaveText(texts[locale].loadError);
  const server = await startApiAgain();
  try {
    await page.getByRole("button", { name: texts[locale].tryAgain }).click();
    await check();
  } finally {
    server.closeAllConnections();
    server.close();
  }
}

for (const locale of locales) {
  test(`B-54 k1 /${locale}: Try again on the sponsor pages shows the API amounts`, async ({ page, request }) => {
    const lucky = await apiCampaign(request, "lucky-rescue");
    const name = lucky.name[locale];
    const progress = shown(locale, lucky).progress;
    await page.goto(`/${locale}/sponsors?campaigns=lucky-rescue&amount=150`);
    await tryAgain(page, locale, async () => {
      await expect(sponsorCard(page, name).locator(".campaign-progress-text")).toHaveText(progress);
      await expect(page.getByRole("checkbox", { name, exact: true })).toBeChecked();
      await expect(page.getByRole("textbox", { name: texts[locale].field })).toHaveValue("150");
    });
    await storeSponsorship(page);
    await page.goto(`/${locale}/sponsors/dashboard`);
    await tryAgain(page, locale, () => expect(dashboardCard(page, name).locator(".campaign-progress-text")).toHaveText(progress));
  });
}
