import { expect } from "@playwright/test";

import { test } from "../../consoleErrors";
import { apiAmounts, bella, donate7, expected } from "./steps";
import { picture } from "./picture";
import { sponsor100 } from "./sponsor";
import { locales, texts } from "./texts";

// Criteria 1 and 4: after a donation, the sponsor pages show the API amounts. A sponsorship changes nothing.
for (const locale of locales) {
  test(`B-54 /${locale}: the sponsor pages show the raised and still-needed amounts of the API`, async ({ page, request }) => {
    const t = texts[locale];
    const main = page.getByRole("main");
    const before = await apiAmounts(request);
    await donate7(page, locale);
    const after = await apiAmounts(request);
    expect(after).toEqual({ ...before, raised: Math.round((before.raised + 7) * 100) / 100 });
    const want = expected(locale, after);

    await page.goto(`/${locale}/sponsors`);
    const card = main.locator("li").filter({ has: page.getByRole("checkbox", { name: t.bella }) });
    await expect(card.locator(".campaign-progress-text")).toHaveText(want.progress);
    await expect(card.getByText(t.needs)).toHaveText(want.needs);
    await picture(page, `k1-sponsors-${locale}`);

    await sponsor100(page, locale);
    const item = main.getByRole("listitem").filter({ hasText: t.bella });
    await expect(item.locator(".campaign-progress-text")).toHaveText(want.progress);
    await picture(page, `k1-dashboard-${locale}`);

    // Criterion 4: the sponsorship stays in the tab, and the API amount does not change.
    expect(await apiAmounts(request)).toEqual(after);
    expect(await page.evaluate(() => sessionStorage.getItem("pawkind-sponsorships"))).toContain(bella);
  });
}
