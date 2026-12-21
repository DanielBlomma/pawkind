import { expect, type Page } from "@playwright/test";

// K4: the flow asks for no account and no card data, and no recurring option is selected.
const forbiddenControl = /sign in|sign up|log in|login|register|account|card|password|daftar|masuk|akaun|kad|kata laluan/i;
export const recurring = /monthly|every month|recurring|subscri|bulanan|setiap bulan|berulang|langgan/i;

export async function expectNoAccountOrCard(page: Page) {
  await expect(page.locator('input[type="password"], input[type="email"], input[type="tel"], input[type="checkbox"], [autocomplete^="cc-"], textarea')).toHaveCount(0);
  for (const role of ["link", "button"] as const) {
    const names = await page.getByRole(role).evaluateAll((elements) => elements.map((element) => element.textContent ?? ""));
    for (const name of names) expect(name, `${role} "${name}"`).not.toMatch(forbiddenControl);
  }
}
