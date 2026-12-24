import { expect, type FileChooser, type Locator, type Page } from "@playwright/test";

const focused = (element: Element) => element === document.activeElement;

/** Presses Tab until the element has the focus, at most 60 times. */
export async function tabTo(page: Page, target: Locator) {
  for (let count = 0; count < 60 && !(await target.evaluate(focused)); count++) await page.keyboard.press("Tab");
  await expect(target).toBeFocused();
}

/** The file dialogs of the page, in their sequence. Call it at the start, so the capture is on before the first key. */
export function fileDialogs(page: Page) {
  const dialogs: FileChooser[] = [];
  page.on("filechooser", (dialog) => {
    dialogs.push(dialog);
  });
  return dialogs;
}

/** Space on the focused file input opens a new file dialog; the dialog gets the file. */
export async function chooseWithSpace(page: Page, dialogs: FileChooser[], file: { name: string; mimeType: string; buffer: Buffer }) {
  const count = dialogs.length;
  await page.keyboard.press("Space");
  await expect.poll(() => dialogs.length).toBe(count + 1);
  await dialogs[count].setFiles(file);
}

/** Tab to the control, then the key. */
export async function press(page: Page, target: Locator, key: string) {
  await tabTo(page, target);
  await page.keyboard.press(key);
}
