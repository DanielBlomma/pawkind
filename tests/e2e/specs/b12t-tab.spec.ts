import { expect, test } from "@playwright/test";

import { dashboardCampaigns as demo } from "../../../apps/web/lib/shelterDashboard";
import { locales, noConsoleErrors, texts } from "./b12t";
import { fillSteps, luna, saveDraft } from "./b12t-flow";

// B-12 (#2302): a reload in the same tab keeps the new Draft. A new tab does not show it.
for (const locale of locales) {
  test(`${locale}: a reload keeps the new Draft, and a new tab does not show it`, async ({ page }) => {
    const done = noConsoleErrors(page);
    const draft = texts[locale].NewCampaign.campaignName.replace("{animal}", luna.name);
    await fillSteps(page, locale);
    await saveDraft(page, locale);
    const cards = page.getByRole("main").locator("li");
    await expect(cards).toHaveCount(demo.length + 1);
    await page.reload();
    await expect(cards).toHaveCount(demo.length + 1);
    await expect(cards.first().getByRole("heading", { level: 3 })).toHaveText(draft);
    await expect(cards.first().locator("img")).toHaveJSProperty("complete", true);
    const tab = await page.context().newPage();
    const tabDone = noConsoleErrors(tab);
    await tab.goto(`/${locale}/shelters/demo`);
    await expect(tab.getByRole("main").locator("li")).toHaveCount(demo.length);
    await expect(tab.getByText(draft)).toHaveCount(0);
    done();
    tabDone();
  });
}
