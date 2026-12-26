import { expect, type Page } from "@playwright/test";

import { texts, type Loc } from "../b19/login";
import { main } from "./list";

/** Continue on the discovery page opens the review. */
export async function toReview(page: Page, locale: Loc) {
  await main(page).getByRole("button", { name: texts[locale].Donate.continue }).click();
  await expect(page).toHaveURL(new RegExp(`/${locale}/sponsors/review\\?campaigns=`));
}

export const confirm = (page: Page, locale: Loc) => main(page).getByRole("button", { name: texts[locale].Sponsors.confirm }).click();

/** The language link in the header opens the same page in the other language. */
export async function changeLanguage(page: Page, from: Loc, to: Loc) {
  const links = page.getByRole("banner").getByRole("navigation", { name: texts[from].Header.language });
  await links.getByRole("link", { name: texts[from].Languages[to] }).click();
  await expect(page.locator("html")).toHaveAttribute("lang", to);
}

/** The ways from the review back to the discovery page: Change, the Back link and the browser Back button. */
export function waysBack(page: Page, locale: Loc) {
  const { change, back } = texts[locale].Sponsors;
  const link = (name: string) => () => main(page).getByRole("link", { name, exact: true }).click();
  return [link(change), link(back), () => page.goBack()];
}
