import { expect, type Page } from "@playwright/test";

// K4: the flow asks for no account and no card data, and no recurring option is selected.
const accountWords = /sign in|sign up|log in|login|register|account|password|daftar|masuk|akaun|kata laluan/i;
const cardWords = /card|kad/i;
export const recurring = /monthly|every month|recurring|subscri|bulanan|setiap bulan|berulang|langgan/i;

async function expectNoControl(page: Page, words: RegExp) {
  for (const role of ["link", "button"] as const) {
    const names = await page.getByRole(role).evaluateAll((elements) => elements.map((element) => element.textContent ?? ""));
    for (const name of names) expect(name, `${role} "${name}"`).not.toMatch(words);
  }
}

/** The amount step and the review page: no account field or control, and no card field or control. */
export async function expectNoAccountOrCard(page: Page) {
  await expect(page.locator('input[type="password"], input[type="email"], input[type="tel"], input[type="checkbox"], [autocomplete^="cc-"], textarea')).toHaveCount(0);
  await expectNoControl(page, accountWords);
  await expectNoControl(page, cardWords);
}

/** The receipt: no card field or control. The optional donor account form is allowed (#3113). */
export async function expectNoCard(page: Page) {
  await expect(page.locator('[autocomplete^="cc-"]')).toHaveCount(0);
  await expectNoControl(page, cardWords);
}
