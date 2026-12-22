import { expect, type Page } from "@playwright/test";

import { accountForm } from "../b119/account";
import { password } from "../b119/donor";
import { tabTo } from "../receipt/helpers";

/** With only the keyboard: the email and the password in the account form of the receipt, then Enter on the submit. */
export async function typeAccount(page: Page, email: string) {
  const form = accountForm(page);
  await tabTo(page, form.email);
  await page.keyboard.press("ControlOrMeta+a");
  await page.keyboard.type(email);
  await page.keyboard.press("Tab");
  await page.keyboard.press("ControlOrMeta+a");
  await page.keyboard.type(password);
  await page.keyboard.press("Tab");
  await expect(form.submit).toBeFocused();
  await page.keyboard.press("Enter");
}
