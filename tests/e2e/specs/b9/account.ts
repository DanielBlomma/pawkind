import { expect, type Page } from "@playwright/test";

import { expectNoCard, expectNoControl } from "./card";

// K4: the flow asks for no account and no card data, and no recurring option is selected.
const accountWords = /sign[\s-]?in|sign[\s-]?up|log[\s-]?in|register|account|password|daftar|masuk|akaun|kata laluan/i;
export const recurring = /monthly|every month|recurring|subscri|bulanan|setiap bulan|berulang|langgan/i;

/** The amount step and the review page: no account field or control, and no card field or control. */
export async function expectNoAccountOrCard(page: Page) {
  await expect(page.locator('input[type="password"], input[type="email"], input[type="tel"], input[type="checkbox"], textarea')).toHaveCount(0);
  await expectNoControl(page, accountWords);
  await expectNoCard(page);
}
