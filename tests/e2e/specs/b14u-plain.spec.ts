import { expect, test } from "@playwright/test";

import { noConsoleErrors } from "./b12t";
import { firstUpdate, locales, texts, toPreview } from "./b14u";

// B-14 (#2135): the text of an update is plain text. It never becomes HTML and never starts an action.
const html = '<a href="https://example.com">Click</a> <b>bold</b> <img src=x onerror="alert(1)"><script>alert(2)</script>\nLine 2';

for (const locale of locales) {
  test(`${locale}: text with HTML shows as plain text in the preview and on the campaign page`, async ({ page }) => {
    const check = noConsoleErrors(page);
    const dialogs: string[] = [];
    page.on("dialog", (dialog) => {
      dialogs.push(dialog.message());
      void dialog.dismiss();
    });
    await toPreview(page, locale, html);
    const preview = page.locator("main .campaign-updates > li");
    expect(await preview.locator("p").evaluate((p) => p.textContent)).toBe(html);
    await expect(preview.locator("a, b, img, script")).toHaveCount(0);
    await page.getByRole("main").getByRole("button", { name: texts[locale].Update.publish }).click();
    await expect(page).toHaveURL(/#updates$/);
    expect(await firstUpdate(page).locator("p").evaluate((p) => p.textContent)).toBe(html);
    await expect(firstUpdate(page).locator("a, b, img, script")).toHaveCount(0);
    expect(dialogs).toEqual([]);
    check();
  });
}
