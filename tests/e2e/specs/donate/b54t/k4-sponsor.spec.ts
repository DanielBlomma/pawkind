import { expect } from "@playwright/test";

import { proof } from "../../b12t-proof";
import { test } from "../../consoleErrors";
import { apiCampaign } from "./api";
import { pageProgress } from "./progress";
import { sponsor } from "./sponsor";
import { storedAmounts, storeSponsorship } from "./stored";

// Criterion 4 (#2329): a simulated sponsorship does not change the public progress in the API or on a page.
const cases = [
  { locale: "en", ids: ["lucky-rescue"], amount: 100 },
  { locale: "ms", ids: ["putih-food", "rimau-eye-treatment"], amount: 50_000 },
] as const;

for (const { locale, ids, amount } of cases) {
  test(`B-54 k4 /${locale}: a sponsorship of RM ${amount} does not change the public progress`, async ({ page, request }) => {
    const before = await Promise.all(ids.map((id) => apiCampaign(request, id)));
    const names = before.map((c) => c.name[locale]);
    // A stored sponsorship of each campaign, so the dashboard shows its progress before the new sponsorship.
    await page.goto(`/${locale}/sponsors`);
    for (const id of ids) await storeSponsorship(page, id, `SIM-B54T-${id.length}`);
    const shownBefore = await pageProgress(page, locale, ids, names);

    await sponsor(page, locale, names, String(amount));
    expect(await storedAmounts(page)).toContain(amount);
    expect(await Promise.all(ids.map((id) => apiCampaign(request, id)))).toEqual(before);
    expect(await pageProgress(page, locale, ids, names)).toEqual(shownBefore);
    await proof(page, locale === "en" ? "k4" : "k4-ms");
  });
}
