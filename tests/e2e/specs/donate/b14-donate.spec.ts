import { expect } from "@playwright/test";

import { formatDate } from "../../../../apps/web/lib/date";
import { formatMoney } from "../../../../apps/web/lib/money";
import { card, locales, messages, published, seedRows } from "../b14";
import { test } from "../consoleErrors";
import { raisedOnPage } from "./journey/steps";
import { receiptRef } from "./steps";

// B-52: after a simulated donation, the dashboard lists it first as Simulated, the seed rows stay last as Demo, and
// Raised is the same as on the public campaign page (decision #2469).
for (const locale of locales) {
  const text = messages[locale];
  const milo = published.find((campaign) => campaign.id === "milo-vaccines")!;

  test(`${locale}: after a simulated donation the dashboard lists it and shows the raised amount of the campaign page`, async ({ page }) => {
    await page.goto(`/${locale}/campaigns/milo-vaccines/donate/review?amount=20`);
    await page.getByRole("button", { name: text.Donate.confirm }).click();
    await receiptRef(page);
    await page.goto(`/${locale}/campaigns/milo-vaccines`);
    const raised = await raisedOnPage(page);

    await page.setViewportSize({ width: 320, height: 640 });
    await page.goto(`/${locale}/shelters/demo`);
    const rows = card(page, milo.name[locale]).locator("tbody tr");
    // The dashboard shows the UTC day of the API time.
    const today = formatDate(new Date().toISOString().slice(0, 10), locale);
    await expect(rows.first()).toHaveText(today + text.Shelter.simulatedLabel + formatMoney(20, locale));
    const seed = seedRows(milo.id, locale);
    expect((await rows.allTextContents()).slice(-seed.length)).toEqual(seed);
    await expect(card(page, milo.name[locale]).locator("tfoot td")).toHaveText(formatMoney(raised, locale));
    // The new rows also fit at 320 CSS px.
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
  });
}
