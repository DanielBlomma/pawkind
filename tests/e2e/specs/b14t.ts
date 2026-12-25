import { expect, type Locator, type Page } from "@playwright/test";

import type { Loc } from "./b14u";
import { sendUpdate } from "./b14u-send";

/** Helpers of the tester specs of B-14 (b14t-*.spec.ts). */
export { firstUpdate, locales, milo, texts, toPreview, today, type Loc } from "./b14u";
export { noConsoleErrors } from "./b12t";
export { proof } from "./b12t-proof";

export const main = (page: Page) => page.getByRole("main");
/** The demo updates as JSON text, or null before the first item of the demo store. */
export const stored = (page: Page) =>
  page.evaluate(() => {
    const text = localStorage.getItem("pawkind-demo");
    return text && JSON.stringify(JSON.parse(text).updates);
  });

/** The update with this exact text on the page. */
export const updateWith = (page: Page, text: string) =>
  page.locator("main .campaign-updates > li").filter({ has: page.getByText(text, { exact: true }) });

/** Sends the update to the demo moderator, publishes it as the demo moderator, and opens the campaign page (B-181). */
export const publish = (page: Page, locale: Loc) => sendUpdate(page, locale);

/** Presses Tab, and the focus must then be on the control. */
export async function tab(page: Page, control: Locator) {
  await page.keyboard.press("Tab");
  await expect(control).toBeFocused();
}
