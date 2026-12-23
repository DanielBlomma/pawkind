import { expect, type Page } from "@playwright/test";

// K4: no card data on the full page.
const cardWords = /card|kad|cvv|cvc/i;
// A cc- token in autocomplete, in any case, at the start or after a section name.
const cardAutocomplete = /(?:^|\s)cc-/i;

/** No link or button has one of the words in its text or its accessible name. */
export async function expectNoControl(page: Page, words: RegExp) {
  for (const role of ["link", "button"] as const) {
    await expect(page.getByRole(role, { name: words })).toHaveCount(0);
    const names = await page.getByRole(role).evaluateAll((elements) => elements.map((element) => element.textContent ?? ""));
    for (const name of names) expect(name, `${role} "${name}"`).not.toMatch(words);
  }
}

/** No card field or card control on the full page. The method radios of the simulated payment are not data fields. */
export async function expectNoCard(page: Page) {
  const autocomplete = await page.locator("[autocomplete]").evaluateAll((all) => all.map((field) => field.getAttribute("autocomplete") ?? ""));
  expect(autocomplete.filter((value) => cardAutocomplete.test(value))).toEqual([]);
  for (const role of ["textbox", "combobox", "spinbutton"] as const) {
    await expect(page.getByRole(role, { name: cardWords })).toHaveCount(0);
  }
  await expectNoControl(page, cardWords);
}
