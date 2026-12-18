import { expect, type Locator, type Page } from "@playwright/test";

import { messages, type Locale } from "./data";

/** Selects the type of help and types the amount, as a user does, after the hydration. */
export async function choose(page: Page, locale: Locale, cause: string, amount: string) {
  const type = page.getByRole("combobox", { name: messages[locale].Browse.causeLabel });
  await expect(type).toBeEnabled();
  await type.selectOption(cause);
  await page.getByRole("textbox", { name: messages[locale].Sponsors.amountLabel }).fill(amount);
}

/** The section "Recommended for you". */
export const section = (page: Page, locale: Locale) =>
  page.getByRole("region", { name: messages[locale].Sponsors.recommendedTitle });

export type Card = { name: string; why: string; rules: string[] };

const spaces = (text: string) => text.replace(/\s/g, " ");

async function readCard(item: Locator): Promise<Card> {
  return {
    name: (await item.locator("h3").textContent()) ?? "",
    why: (await item.locator("strong").textContent()) ?? "",
    rules: (await item.locator("ul > li").allTextContents()).map(spaces),
  };
}

/** Each recommendation card: its name, its "Why this campaign" title and its rule texts (normal spaces). */
export async function cards(page: Page, locale: Locale): Promise<Card[]> {
  const items = await section(page, locale).locator(":scope > ol > li").all();
  return Promise.all(items.map(readCard));
}

/** The campaign ids of the checkboxes of the full list, in the page sequence. */
export const listIds = (page: Page) =>
  page.getByRole("checkbox").evaluateAll((boxes) => boxes.map((box) => (box as HTMLInputElement).value));
