import { expect, type Browser } from "@playwright/test";

import { newShelter, signUpWith } from "../b62/signup";

/** A new shelter that waits for review, logged in on its own browser context. */
export async function waitingShelter(browser: Browser) {
  const member = await (await browser.newContext()).newPage();
  const shelter = newShelter();
  await signUpWith(member, shelter);
  await expect(member).toHaveURL("/en/shelters");
  return { member, shelter };
}
