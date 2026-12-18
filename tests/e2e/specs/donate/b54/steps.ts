import { expect, type APIRequestContext, type Page } from "@playwright/test";

import { formatMoney } from "../../../../../apps/web/lib/money";
import { apiURL } from "../../b20t/api";
import { progressText } from "../../campaignText";
import { receiptRef } from "../steps";
import { texts, type Locale } from "./texts";

/** Bella has a target of RM 3,000, so a donation of RM 7 does not complete it. Other tests give much to Milo. */
export const bella = "bella-leg-surgery";

/** The raised amount and the target of Bella in the API. */
export async function apiAmounts(request: APIRequestContext) {
  const response = await request.get(`${apiURL}/campaigns/${bella}`);
  expect(response.status()).toBe(200);
  const { raised, target } = (await response.json()) as { raised: number; target: number };
  return { raised, target };
}

/** The progress text and the "still needs" text that the pages must show for these API amounts. */
export function expected(locale: Locale, { raised, target }: { raised: number; target: number }) {
  const needs = Math.round((target - raised) * 100) / 100;
  return { progress: progressText(locale, raised, target), needs: `${texts[locale].needs}${formatMoney(needs, locale)}` };
}

/** One simulated donation of RM 7 on the campaign page of Bella, with the mouse, to the receipt. */
export async function donate7(page: Page, locale: Locale) {
  const t = texts[locale];
  const main = page.getByRole("main");
  await page.goto(`/${locale}/campaigns/${bella}`);
  await main.getByRole("link", { name: t.donate }).click();
  await page.getByText(t.other, { exact: true }).click();
  await page.getByRole("textbox", { name: t.field }).fill("7");
  await main.getByRole("button", { name: t.continue }).click();
  await main.getByRole("button", { name: t.confirm }).click();
  await receiptRef(page, bella);
  await expect(main.getByRole("heading", { level: 1 })).toHaveText(t.receipt);
}
