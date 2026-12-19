import { expect, type Page } from "@playwright/test";

import { logIn, texts, type Loc } from "../b19/login";
import { approvedShelter } from "../b22/steps";

/** A new approved shelter. The member logs out, then logs in again with the login form. */
export async function loggedInMember(page: Page, locale: Loc = "en") {
  const shelter = await approvedShelter(page, locale);
  const main = page.getByRole("main");
  await main.getByRole("button", { name: texts[locale].Shelter.logOut }).click();
  // Wait for the end of the log out, else its navigation can stop the next goto.
  await expect(main.getByRole("link", { name: texts[locale].ShelterStart.logIn })).toBeVisible();
  await logIn(page, shelter, locale);
  return shelter;
}
