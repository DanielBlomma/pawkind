import { expect, type Page } from "@playwright/test";

import { formatMoney } from "../../../../apps/web/lib/money";
import { proof } from "../b12t-proof";
import { texts, type Locale } from "./data";

export * from "./data";

/** The donation table of the card that links to the campaign page. */
export const table = (page: Page, locale: Locale, id: string) =>
  page
    .locator("main li")
    .filter({ has: page.locator(`a[href="/${locale}/campaigns/${id}"]`) })
    .getByRole("table", { name: texts[locale].title });

/** The dashboard card shows these rows and this raised amount. */
export async function expectCard(page: Page, locale: Locale, id: string, rows: string[][], raised: number) {
  const body = table(page, locale, id).locator("tbody tr");
  const cells: string[][] = [];
  for (const tr of await body.all()) cells.push(await tr.locator("td").allTextContents());
  // A row has 2 cells: the date with its mark (a line under the date), and the amount.
  const expected = rows.map(([date, mark, amount]) => [date + mark, amount]);
  expect(cells).toEqual(expected.length ? expected : [[texts[locale].none]]);
  await expect(table(page, locale, id).locator("tfoot tr")).toHaveText(texts[locale].raised + formatMoney(raised, locale));
}

/** No horizontal scroll at the width, then the screenshot. */
export async function shot(page: Page, name: string, locale: Locale, width: number) {
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
  await proof(page, locale === "en" ? name : `${name}-ms`, [width]);
}
