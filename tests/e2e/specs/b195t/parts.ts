import { expect, type Page } from "@playwright/test";

import { texts, type Loc } from "../b19/login";
import { expectSeen } from "../b158t/seen";
import { uuid } from "../b31/texts";
import { main } from "./list";

export type Row = [name: string, amount: string];
const spaces = (text: string) => text.replace(/\s+/g, " ").trim();
const heading = (page: Page) => page.getByRole("heading", { level: 1 });
const card = (page: Page, locale: Loc) =>
  main(page).locator(".pk-card").filter({ has: page.getByRole("heading", { name: texts[locale].Sponsors.partsTitle }) });

/** The page has this title and exactly these rows with the total. The user sees each row, and no id. */
async function expectParts(page: Page, locale: Loc, title: string, rows: Row[], total: string, ids: string[]) {
  await expect(heading(page)).toHaveText(title);
  const cells = card(page, locale).locator("dt, dd");
  const shown = async () => (await cells.allInnerTexts()).map(spaces);
  await expect.poll(shown).toEqual([...rows, [texts[locale].Sponsors.total, total]].flat());
  await expectSeen(cells);
  const text = `${await page.title()} ${await page.locator("body").innerText()}`;
  for (const id of ids) expect(text).not.toContain(id);
}

export type Parts = [rows: Row[], total: string, ids: string[]];
export const expectReview = (page: Page, locale: Loc, ...parts: Parts) =>
  expectParts(page, locale, texts[locale].Sponsors.reviewTitle, ...parts);

/** The confirmation also shows the reference of its URL, and gives it. */
export async function expectConfirmation(page: Page, locale: Loc, ...parts: Parts) {
  await expect(page).toHaveURL(new RegExp(`/${locale}/sponsors/confirmation\\?ref=${uuid}$`));
  await expectParts(page, locale, texts[locale].Sponsors.confirmationTitle, ...parts);
  const reference = new URL(page.url()).searchParams.get("ref")!;
  const shown = main(page).getByText(reference, { exact: true });
  await expect(shown).toHaveCount(1);
  await expectSeen(shown);
  return reference;
}
