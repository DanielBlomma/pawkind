import { expect, type FileChooser, type Locator, type Page } from "@playwright/test";

/** Presses Tab until the control has the focus. */
export async function tabTo(page: Page, control: Locator) {
  for (let i = 0; i < 40 && !(await control.evaluate((e) => e === document.activeElement)); i++) await page.keyboard.press("Tab");
  await expect(control).toBeFocused();
}

/**
 * Tab to the file input, then Space opens the native file dialog of the browser. No drag and drop.
 * Under load, headless Chromium sometimes gives no file chooser event for one Space. Then the test presses Space again.
 */
export async function choose(page: Page, input: Locator, files: Parameters<Locator["setInputFiles"]>[0]) {
  await tabTo(page, input);
  let chooser: FileChooser | undefined;
  for (let i = 0; i < 3 && !chooser; i++) {
    const event = page.waitForEvent("filechooser", { timeout: 3000 }).catch(() => undefined);
    await page.keyboard.press("Space");
    chooser = await event;
  }
  await chooser!.setFiles(files);
}
