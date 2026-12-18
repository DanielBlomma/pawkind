import { expect } from "@playwright/test";

import { expectLoaded, pngPhoto } from "./b12-new-helpers";
import { locales, newCampaign } from "./b12-new-page";
import { test } from "./consoleErrors";

/** B-12, criterion 5 for step 1: the keyboard and the native file dialog, without drag and drop. */

for (const locale of locales) {
  test(`${locale}: the photo step works with the keyboard and the native file dialog, without drag and drop`, async ({ page }) => {
    const { t, main, heading, step } = newCampaign(page, locale);
    const photo = await pngPhoto(page);
    // Playwright catches the file dialog only after it sends a command to the browser, without a wait.
    // Wait before the page loads, so the browser catches the dialog before the Space press.
    const chooser = page.waitForEvent("filechooser");
    await page.goto(`/${locale}/shelters/new`);
    // Tab to the file input and open the file dialog of the browser with the Space key.
    const input = main.getByLabel(t.photoLabel);
    for (let index = 0; index < 40; index++) {
      await page.keyboard.press("Tab");
      if (await input.evaluate((element) => element === document.activeElement)) break;
    }
    await expect(input).toBeFocused();
    await page.keyboard.press("Space");
    await (await chooser).setFiles(photo);
    await expectLoaded(main.getByRole("img", { name: t.photoPreview }));
    // Continue with the keyboard.
    await page.keyboard.press("Tab");
    await expect(main.getByRole("button", { name: t.continue })).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(heading).toContainText(step(2));
  });
}
