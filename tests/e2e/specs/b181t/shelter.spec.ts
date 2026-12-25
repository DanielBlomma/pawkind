import { expect } from "@playwright/test";

import { locales, texts } from "../b19/login";
import { openDraft } from "../b13t";
import { test } from "../consoleErrors";
import { readDemo } from "../demoStore";
import { proveDashboard, proveOtherBrowser } from "./prove";
import { lunaCard, recordBodies, rejectAll, resetButton } from "./steps";

const reason = "The photo does not show the eye.";

/** B-181 T1: criteria 1, 4 and 5 for the demo shelter, all of criterion 6, and axe (criterion 7). */
for (const locale of locales) {
  test(`b181t ${locale}: the demo shelter sends, sees the reason, and resets; no other browser sees it`, async ({ page, browser, baseURL }) => {
    const [t, main] = [texts[locale], page.getByRole("main")];
    const bodies = recordBodies(page);
    await openDraft(page, locale);
    await main.getByRole("button", { name: t.DraftEditor.preview }).click();
    await main.getByRole("button", { name: t.DraftEditor.send }).click();
    await expect(page).toHaveURL(`/${locale}/shelters/demo`);
    await expect(lunaCard(page)).toContainText(t.Shelter.status.waiting);
    await proveDashboard(page, locale, "k1");

    await proveOtherBrowser(browser, baseURL, locale);

    await rejectAll(page, reason);
    await expect(lunaCard(page)).toContainText(t.Shelter.status.rejected);
    await expect(lunaCard(page)).toContainText(`${t.Shelter.reasonLabel} ${reason}`);
    await proveDashboard(page, locale, "k4");

    await resetButton(page, locale).click();
    await expect(main.getByRole("status").filter({ hasText: t.Shelter.resetDone })).toBeVisible();
    await expect(lunaCard(page)).toHaveCount(0);
    expect(await readDemo(page)).toEqual({ campaigns: [], updates: [] });
    await proveDashboard(page, locale, "k6");
    expect(bodies.filter((body) => body.includes("Luna"))).toEqual([]);
  });
}
