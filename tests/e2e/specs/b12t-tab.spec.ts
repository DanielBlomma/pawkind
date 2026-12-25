import { expect, test } from "@playwright/test";

import { dashboardCampaigns as demo } from "../../../apps/web/lib/shelterDashboard";
import { locales, noConsoleErrors, texts } from "./b12t";
import { fillSteps, luna, saveDraft } from "./b12t-flow";
import { expectSeen } from "./b158t/seen";
import { expectOtherBrowserEmpty } from "./b12t-other";

// B-12, B-181 (#3517): a reload and a new tab of the browser show the new Draft. Another browser does not show it.
for (const locale of locales) {
  test(`${locale}: a reload and a new tab show the new Draft, and another browser does not`, async ({ page, browser, baseURL }) => {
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
    await expect(tab.getByRole("main").locator("li")).toHaveCount(demo.length + 1);
    await expectSeen(tab.getByText(draft));
    await expectOtherBrowserEmpty(browser, baseURL, locale, draft);
    done();
    tabDone();
  });
}
