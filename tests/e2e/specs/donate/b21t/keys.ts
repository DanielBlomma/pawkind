import { expect, type Page } from "@playwright/test";

import { raisedOnPage, tabTo } from "../journey/steps";
import { receiptRef } from "../steps";
import { expectSeen } from "./seen";
import { texts, type Locale } from "./texts";

/** Tab to the control, see it, and push Enter. */
export async function enter(page: Page, name: string, role: "link" | "button" = "link") {
  const control = page.getByRole("main").getByRole(role, { name, exact: true });
  await tabTo(page, control);
  await expectSeen(control);
  await page.keyboard.press("Enter");
}

/** Discover, keys only: the chip Medical care, then Milo. Gives the raised amount. */
export async function openMilo(page: Page, locale: Locale) {
  const t = texts[locale];
  await page.goto(`/${locale}`);
  await expect(page.getByRole("button", { name: t.medical })).toBeEnabled();
  await enter(page, t.medical, "button");
  await expect(page.getByRole("status").filter({ hasText: t.three })).toBeVisible();
  await enter(page, t.milo);
  await expect(page).toHaveURL(`/${locale}/campaigns/milo-vaccines`);
  return raisedOnPage(page);
}

/** On the campaign page, with only the keyboard: type the amount, check it, and confirm. Gives the reference. */
export async function donateWithKeys(page: Page, locale: Locale, amount: string) {
  const t = texts[locale];
  await enter(page, t.donate);
  await expect(page).toHaveURL(`/${locale}/campaigns/milo-vaccines/donate`);
  await tabTo(page, page.getByRole("radio").first());
  await page.keyboard.press("Space");
  while (!(await page.getByRole("radio", { name: t.other }).isChecked())) await page.keyboard.press("ArrowDown");
  await page.keyboard.press("Tab");
  await expect(page.getByRole("textbox", { name: t.field })).toBeFocused();
  await page.keyboard.type(amount);
  await enter(page, t.continue, "button");
  await expect(page).toHaveURL(`/${locale}/campaigns/milo-vaccines/donate/review?amount=${amount}`);
  await enter(page, t.confirm, "button");
  return receiptRef(page);
}
