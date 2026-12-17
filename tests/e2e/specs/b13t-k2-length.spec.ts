import { expect, test } from "@playwright/test";

import { locales, noConsoleErrors, texts } from "./b12t";
import { field, openDraft } from "./b13t";

const story1000 = "Luna is calm. ".repeat(72).slice(0, 999) + "!";

// K2 limits: a story of 1,000 characters goes to the preview. A typed 1,001st character is not kept.
for (const locale of locales) {
  test(`${locale}: K2 a story of 1,000 characters shows in full, and 1,001 is not possible`, async ({ page }) => {
    const [t, main] = [texts[locale].DraftEditor, page.getByRole("main")];
    const done = noConsoleErrors(page);
    await openDraft(page, locale);
    const story = field(page, locale, "story");
    await story.fill(story1000);
    await story.press("End");
    await story.pressSequentially("x");
    await expect(story).toHaveValue(story1000);
    await main.getByRole("button", { name: t.preview }).click();
    const text = await main.getByRole("article").locator("p").first().textContent();
    expect(text).toBe(story1000);
    expect(text?.length).toBe(1000);
    await main.getByRole("button", { name: t.backToEdit }).click();
    await story.fill(story1000 + "x");
    await expect(story).toHaveValue(story1000);
    done();
  });
}
