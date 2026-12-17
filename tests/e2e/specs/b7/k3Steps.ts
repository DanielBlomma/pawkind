import { expect, type Page } from "@playwright/test";

import { type Locale, messages } from "../campaignText";
import { allIds, expectList, search, select } from "./steps";

/** K3: a search with no result says so, and the clear button empties the search and gives the focus to it. */
export async function searchWithNoResult(page: Page, locale: Locale) {
  const text = messages(locale).Browse;
  const clear = page.getByRole("button", { name: text.clear });
  const noResult = page.getByText(text.noResults, { exact: true });
  await expect(clear).toHaveCount(0);
  await expect(noResult).toHaveCount(0);

  // Only spaces in the search field is no search.
  await search(page, locale).fill("   ");
  await expectList(page, locale, allIds);
  await expect(noResult).toHaveCount(0);

  // A search with no result.
  await search(page, locale).fill("zebra");
  await expectList(page, locale, []);
  await expect(noResult).toBeVisible();
  await expect(clear).toBeVisible();
  await clear.click();
  await expectList(page, locale, allIds);
  await expect(search(page, locale)).toBeFocused();
  await expect(search(page, locale)).toHaveValue("");
  await expect(noResult).toHaveCount(0);
}

/** K3: a search and three filters with no result. */
export async function filtersWithNoResult(page: Page, locale: Locale) {
  await search(page, locale).fill("a");
  await select(page, locale, "speciesLabel").selectOption("rabbit");
  await select(page, locale, "locationLabel").selectOption("johor");
  await select(page, locale, "causeLabel").selectOption("medical");
  await expectList(page, locale, []);
  await expect(page.getByText(messages(locale).Browse.noResults, { exact: true })).toBeVisible();
}
