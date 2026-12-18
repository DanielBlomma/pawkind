import { expect, test, type Locator } from "@playwright/test";

import { locales, noConsoleErrors, texts } from "./b12t";
import { tabTo } from "./b12t-keys";
import { field, openDraft, parts } from "./b13t";

const shown = (l: Locator) => l.evaluate((e) => getComputedStyle(e).outlineStyle !== "none" || getComputedStyle(e).boxShadow !== "none");

// Keyboard only: from "Edit draft" on the dashboard to Published, with Tab, typed text and Enter. The focus shows.
for (const locale of locales) {
  test(`${locale}: the shelter edits, previews and publishes with the keyboard only`, async ({ page }) => {
    const [t, main] = [texts[locale].DraftEditor, page.getByRole("main")];
    const done = noConsoleErrors(page);
    await openDraft(page, locale);
    await page.goto(`/${locale}/shelters/demo`);
    await tabTo(page, main.getByRole("link", { name: t.editLink }));
    await page.keyboard.press("Enter");
    await expect(main.locator("h1")).toHaveText(t.editTitle);
    for (const part of parts) {
      await tabTo(page, field(page, locale, part));
      expect(await shown(field(page, locale, part))).toBe(true);
      await page.keyboard.press("ControlOrMeta+A");
      await page.keyboard.type(`Key ${part}`);
    }
    const preview = main.getByRole("button", { name: t.preview });
    await tabTo(page, preview);
    expect(await shown(preview)).toBe(true);
    await page.keyboard.press("Enter");
    await expect(main.locator("h1")).toHaveText(t.previewTitle);
    await expect(main.locator("h1")).toBeFocused();
    await expect(main.getByRole("article")).toContainText("Key story");
    await tabTo(page, main.getByRole("button", { name: t.approve }));
    await page.keyboard.press("Enter");
    const card = main.getByRole("listitem").filter({ hasText: "Key title" });
    await expect(card).toContainText(texts[locale].Shelter.status.published);
    done();
  });
}
