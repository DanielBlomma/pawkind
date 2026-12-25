import { expect } from "@playwright/test";

import { locales, texts } from "../b19/login";
import { luna } from "../b13t";
import { test } from "../consoleErrors";
import { readDemo } from "../demoStore";
import { proveDashboard, proveOtherBrowser } from "./prove";
import { expectNoDemoData, recordRequests } from "./requests";
import { sendCampaign, sendUpdate } from "./send";
import { rejectLuna } from "./moderator";
import { lunaCard, resetButton, updateOnDashboard } from "./steps";

const [reason, update] = ["The photo does not show the eye.", "Milo sleeps well now."];

/** B-181 T1: criteria 1, 4 and 5 for the demo shelter, all of criterion 6, and axe (criterion 7). */
for (const locale of locales) {
  test(`b181t ${locale}: the demo shelter sends, sees the reason, and resets; no other browser sees it`, async ({ page, browser, baseURL }) => {
    const t = texts[locale];
    const sent = recordRequests(page);
    const noDemoData = () => expectNoDemoData(sent, new URL(baseURL!).origin, [luna.name, luna.care, update]);
    await sendCampaign(page, locale);
    noDemoData();
    await proveDashboard(page, locale, "k1-shelter", [lunaCard(page).getByText(t.Shelter.status.waiting)]);

    await sendUpdate(page, locale, update);
    await rejectLuna(page, locale, reason);
    noDemoData();
    const card = lunaCard(page);
    await proveDashboard(page, locale, "k4", [card.getByText(t.Shelter.status.rejected), card.getByText(reason), updateOnDashboard(page, update)]);
    noDemoData();
    await proveOtherBrowser(browser, baseURL, locale, update);

    await resetButton(page, locale).click();
    await expect(lunaCard(page)).toHaveCount(0);
    await expect(updateOnDashboard(page, update)).toHaveCount(0);
    expect(await readDemo(page)).toEqual({ campaigns: [], updates: [] });
    await proveDashboard(page, locale, "k6", [page.getByRole("main").getByRole("status").filter({ hasText: t.Shelter.resetDone })]);
    noDemoData();
  });
}
