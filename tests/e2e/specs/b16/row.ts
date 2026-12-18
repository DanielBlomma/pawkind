import type { Page } from "@playwright/test";

/** The value of the summary row with this term. */
export const row = (page: Page, term: string) =>
  page.locator(".donate-summary > div").filter({ has: page.getByRole("term").getByText(term, { exact: true }) }).getByRole("definition");
