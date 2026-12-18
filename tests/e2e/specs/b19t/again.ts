import { expect, type Locator, type Page } from "@playwright/test";

import { checkPage, paste, tabTo } from "./steps";

type Form = { email: Locator; password: Locator };

/** Enter with empty fields, then with the email only: the error, and the focus on the empty field. */
export async function sendEmpty(page: Page, form: Form, error: string, email: string) {
  const alert = page.getByRole("main").getByRole("alert");
  await tabTo(page, form.email);
  await page.keyboard.press("Enter");
  await expect(alert).toHaveText(error);
  await expect(form.email).toBeFocused();
  await checkPage(page);
  await paste(page, email);
  await expect(form.email).toHaveValue(email);
  await page.keyboard.press("Enter");
  await expect(alert).toHaveText(error);
  await expect(form.password).toBeFocused();
}

/** From the password field: Shift+Tab, paste the email, Tab, paste the password, and Enter. */
export async function sendAgain(page: Page, email: string, password: string) {
  await page.keyboard.press("Shift+Tab");
  await paste(page, email);
  await page.keyboard.press("Tab");
  await paste(page, password);
  await page.keyboard.press("Enter");
}
