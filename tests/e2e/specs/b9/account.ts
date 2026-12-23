import { expect, type Page } from "@playwright/test";

// K4: the flow asks for no account and no card data, and no recurring option is selected.
const accountWords = /sign in|sign up|log in|login|register|account|password|daftar|masuk|akaun|kata laluan/i;
const cardWords = /card|kad/i;
export const recurring = /monthly|every month|recurring|subscri|bulanan|setiap bulan|berulang|langgan/i;
// A cc- token at the start of autocomplete, or after a section name.
const cardAutocomplete = '[autocomplete^="cc-"], [autocomplete*=" cc-"]';

// The text and the accessible name of each link and button.
async function expectNoControl(page: Page, words: RegExp) {
  for (const role of ["link", "button"] as const) {
    await expect(page.getByRole(role, { name: words })).toHaveCount(0);
    const names = await page.getByRole(role).evaluateAll((elements) => elements.map((element) => element.textContent ?? ""));
    for (const name of names) expect(name, `${role} "${name}"`).not.toMatch(words);
  }
}

// No card field on the full page. The method radios of the simulated payment are not data fields.
async function expectNoCardData(page: Page) {
  await expect(page.locator(cardAutocomplete)).toHaveCount(0);
  for (const role of ["textbox", "combobox", "spinbutton"] as const) {
    await expect(page.getByRole(role, { name: cardWords })).toHaveCount(0);
  }
  await expectNoControl(page, cardWords);
}

/** The amount step and the review page: no account field or control, and no card field or control. */
export async function expectNoAccountOrCard(page: Page) {
  await expect(page.locator('input[type="password"], input[type="email"], input[type="tel"], input[type="checkbox"], textarea')).toHaveCount(0);
  await expectNoControl(page, accountWords);
  await expectNoCardData(page);
}

/** The receipt: no card field or control. The optional donor account form is allowed (#3113). */
export const expectNoCard = expectNoCardData;
