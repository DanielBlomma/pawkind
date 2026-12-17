import { expect, type Locator, type Page } from "@playwright/test";

import { milo, texts, type Loc } from "./b14u";

/** Helpers of the tester specs of B-14 (b14t-*.spec.ts). */
export { firstUpdate, locales, milo, texts, toPreview, today, type Loc } from "./b14u";
export { noConsoleErrors } from "./b12t";
export { proof } from "./b12t-proof";

export const main = (page: Page) => page.getByRole("main");
export const stored = (page: Page) => page.evaluate(() => sessionStorage.getItem("pawkind-campaign-updates"));

/** The update with this exact text on the page. */
export const updateWith = (page: Page, text: string) =>
  page.locator("main .campaign-updates > li").filter({ has: page.getByText(text, { exact: true }) });

/** Pushes Approve and publish and waits for the campaign page. */
export async function publish(page: Page, locale: Loc) {
  await main(page).getByRole("button", { name: texts[locale].Update.publish }).click();
  await expect(page).toHaveURL(`/${locale}/campaigns/${milo.id}#updates`);
}

/** Presses Tab, and the focus must then be on the control. */
export async function tab(page: Page, control: Locator) {
  await page.keyboard.press("Tab");
  await expect(control).toBeFocused();
}
