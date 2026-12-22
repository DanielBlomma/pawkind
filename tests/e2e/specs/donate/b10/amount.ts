import path from "node:path";

import { expect, type Locator, type Page } from "@playwright/test";

import { rm, text, type Locale } from "./helpers";

/** The donor chooses an amount on the amount step and goes to the review page (with the mouse or touch). */
export async function chooseAmount(page: Page, locale: Locale, amount: string) {
  const preset = page.getByRole("radio", { name: rm(amount), exact: true });
  if (["20", "50", "100"].includes(amount)) {
    await preset.check();
  } else {
    await page.getByRole("radio", { name: text[locale].other }).check();
    await page.getByRole("textbox", { name: text[locale].field }).fill(amount);
  }
  await page.getByRole("button", { name: text[locale].continue }).click();
  await expect(page.getByRole("button", { name: text[locale].confirm })).toBeVisible();
}

/** Presses Tab until the target has the focus. Only the keyboard moves the focus. The target must match one element. */
export async function tabTo(page: Page, target: Locator) {
  await expect(target).toHaveCount(1);
  for (let i = 0; i < 60; i++) {
    await page.keyboard.press("Tab");
    if (await target.evaluate((element) => element === document.activeElement).catch(() => false)) return;
  }
  throw new Error(`Tab did not reach ${target}`);
}

/** The screenshots of the proof go to BEVIS_DIR, only when it is set. The picture is the viewport at the given element. */
export async function proof(page: Page, name: string, at: Locator, block: ScrollLogicalPosition = "start") {
  const dir = process.env.BEVIS_DIR;
  if (!dir) return;
  await at.evaluate((element, position) => element.scrollIntoView({ block: position }), block);
  await page.screenshot({ path: path.join(dir, `${name}.png`) });
}
