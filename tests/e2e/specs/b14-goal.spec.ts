import { expect, test } from "@playwright/test";

import { formatMoney } from "../../../apps/web/lib/money";
import { sum } from "./b14";
import { locales, main, milo, noConsoleErrors, publish, toPreview, today, updateWith } from "./b14t";
import { raisedTexts } from "./b14t-k3-sum";

// The goal of plan-b14, from start to end: a shelter writes, previews and publishes an update,
// a donor sees it with its date, and the raised amount stays the sum of the recorded donations.
for (const locale of locales) {
  test(`${locale}: the goal of B-14 from the shelter to the donor`, async ({ page }) => {
    const check = noConsoleErrors(page);
    const text = `Goal of B-14 (${locale})`;
    const before = await raisedTexts(page, locale);
    expect(before.money).toContain(formatMoney(sum(milo.id), locale));
    await toPreview(page, locale, text);
    await page.goto(`/${locale}/campaigns/${milo.id}`);
    await expect(main(page).getByText(text, { exact: true })).toHaveCount(0);
    await toPreview(page, locale, text);
    await publish(page, locale);
    await page.goto(`/${locale}`);
    await main(page).getByRole("link", { name: milo.name[locale], exact: true }).click();
    await expect(updateWith(page, text).locator("time")).toHaveText(today(locale));
    expect(await raisedTexts(page, locale)).toEqual(before);
    check();
  });
}
