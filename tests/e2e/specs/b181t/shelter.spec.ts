import { expect } from "@playwright/test";

import { locales, texts } from "../b19/login";
import { luna } from "../b13t";
import { test } from "../consoleErrors";
import { readDemo } from "../demoStore";
import { proveDashboard, proveOtherBrowser } from "./prove";
import { expectNoDemoData, recordRequests } from "./requests";
import { lunaCard, rejectAll, resetButton, sendCampaign, sendUpdate, updateOnDashboard } from "./steps";

const [reason, update] = ["The photo does not show the eye.", "Luna sleeps well now."];

/** B-181 T1: criteria 1, 4 and 5 for the demo shelter, all of criterion 6, and axe (criterion 7). */
for (const locale of locales) {
  test(`b181t ${locale}: the demo shelter sends, sees the reason, and resets; no other browser sees it`, async ({ page, browser, baseURL }) => {
    const [t, main] = [texts[locale], page.getByRole("main")];
    const sent = await recordRequests(page);
    await sendCampaign(page, locale);
    await proveDashboard(page, locale, "k1", [lunaCard(page).getByText(t.Shelter.status.waiting)]);
    await proveOtherBrowser(browser, baseURL, locale);

    await sendUpdate(page, locale, update);
    await rejectAll(page, reason);
    const seen = [lunaCard(page).getByText(t.Shelter.status.rejected), lunaCard(page).getByText(reason), updateOnDashboard(page, update)];
    await proveDashboard(page, locale, "k4", seen);

    await resetButton(page, locale).click();
    const done = main.getByRole("status").filter({ hasText: t.Shelter.resetDone });
    await expect(lunaCard(page)).toHaveCount(0);
    await expect(updateOnDashboard(page, update)).toHaveCount(0);
    expect(await readDemo(page)).toEqual({ campaigns: [], updates: [] });
    await proveDashboard(page, locale, "k6", [done]);
    expectNoDemoData(sent, [luna.name, luna.care, update]);
  });
}
