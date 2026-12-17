import { expect, type Locator, type Page } from "@playwright/test";

/** Presses Tab until the control has the focus. */
export async function tabTo(page: Page, control: Locator) {
  for (let i = 0; i < 40 && !(await control.evaluate((e) => e === document.activeElement)); i++) await page.keyboard.press("Tab");
  await expect(control).toBeFocused();
}

/** Tab to the file input, then Space opens the native file dialog of the browser. No drag and drop. */
export async function choose(page: Page, input: Locator, files: Parameters<Locator["setInputFiles"]>[0]) {
  await tabTo(page, input);
  const [chooser] = await Promise.all([page.waitForEvent("filechooser", { timeout: 5000 }), page.keyboard.press("Space")]);
  await chooser.setFiles(files);
}
