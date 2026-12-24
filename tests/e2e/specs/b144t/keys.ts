import { expect, type Locator, type Page } from "@playwright/test";

const focused = (element: Element) => element === document.activeElement;

/** Presses Tab until the element has the focus, at most 60 times. */
export async function tabTo(page: Page, target: Locator) {
  for (let count = 0; count < 60 && !(await target.evaluate(focused)); count++) await page.keyboard.press("Tab");
  await expect(target).toBeFocused();
}

/** Space on the focused file input opens the file dialog; the dialog gets the file. */
export async function chooseWithSpace(page: Page, file: { name: string; mimeType: string; buffer: Buffer }) {
  const chooser = page.waitForEvent("filechooser");
  await page.keyboard.press("Space");
  await (await chooser).setFiles(file);
}

/** Tab to the control, then the key. */
export async function press(page: Page, target: Locator, key: string) {
  await tabTo(page, target);
  await page.keyboard.press(key);
}
