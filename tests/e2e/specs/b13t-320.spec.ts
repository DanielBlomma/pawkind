import { expect, test } from "@playwright/test";

import { locales, noConsoleErrors, texts } from "./b12t";
import { at320 } from "./b12t-check";
import { field, openDraft } from "./b13t";
import { broken } from "./b13t-words";
import { saveSettings, settingModes } from "./pages";

// Larger text and all settings on at 320 CSS px: the editor, the errors and the preview fit, and no word breaks.
for (const locale of locales) {
  test(`${locale}: the editor works with Larger text at 320 CSS px`, async ({ page }) => {
    const [t, main] = [texts[locale].DraftEditor, page.getByRole("main")];
    const done = noConsoleErrors(page);
    await saveSettings(page, settingModes[1].storage);
    await page.setViewportSize({ width: 320, height: 800 });
    await openDraft(page, locale);
    expect(await broken(page)).toEqual([]);
    await at320(page, `${locale}-large-edit`);
    await field(page, locale, "story").fill("");
    await main.getByRole("button", { name: t.preview }).click();
    await expect(main.getByRole("alert")).toBeVisible();
    expect(await broken(page)).toEqual([]);
    await at320(page, `${locale}-large-error`);
    await field(page, locale, "story").fill("Luna sleeps.");
    await main.getByRole("button", { name: t.preview }).click();
    await expect(main.locator("h1")).toHaveText(t.previewTitle);
    expect(await broken(page)).toEqual([]);
    await at320(page, `${locale}-large-preview`);
    done();
  });
}
