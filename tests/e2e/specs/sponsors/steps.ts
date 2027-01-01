import { expect, test as base, type Locator, type Page } from "@playwright/test";

/**
 * B-15, task 1: a company sponsor filters the sponsor opportunities by type of help, selects one campaign or a portfolio,
 * enters one amount and confirms a simulated sponsorship. The amount splits as evenly as possible, and the sum is the amount.
 */

// The test fails on a page error, a console error or a dialog.
export const test = base.extend<{ errors: void }>({
  errors: [async ({ page }, use) => {
    const errors: string[] = [];
    page.on("console", (message) => {
      if (message.type() === "error") errors.push(`${message.text()} ${message.location().url}`);
    });
    page.on("pageerror", (error) => errors.push(error.message));
    page.on("dialog", (dialog) => {
      errors.push(`dialog: ${dialog.message()}`);
      void dialog.dismiss();
    });
    await use();
    expect(errors).toEqual([]);
  }, { auto: true }],
});

/** Presses Tab until the target has the focus. Only the keyboard moves the focus. */
export async function tabTo(page: Page, target: Locator) {
  for (let i = 0; i < 80; i++) {
    await page.keyboard.press("Tab");
    if (await target.evaluate((element) => element === document.activeElement).catch(() => false)) return;
  }
  throw new Error(`Tab did not reach ${target}`);
}

/** The rows of the summary lists as [term, value] pairs. formatMoney gives a no-break space. */
export async function rows(page: Page) {
  return page.locator(".donate-summary > div").evaluateAll((divs) => {
    const result: string[][] = [];
    for (const div of divs) result.push(Array.from(div.children, (cell) => (cell.textContent ?? "").replace(/ /g, " ")));
    return result;
  });
}

export const notice = (page: Page) => page.locator(".donate-notice");
