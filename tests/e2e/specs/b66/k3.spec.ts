import { expect } from "@playwright/test";

import { locales, texts } from "../b19/login";
import { editTitle } from "../b22/editor";
import { approvedShelter, saveInApi } from "../b22/steps";
import { test } from "../consoleErrors";
import { approveAsFood } from "./moderator";
import { fill } from "./public";
import { send } from "./steps";

/** B-66 criterion 3 with #3242: no translation step. A failed translation: the original text with a note. */
for (const locale of locales) {
  test(`${locale}: no translation step; a failed translation shows the original text with its note`, async ({ page, browser }) => {
    const t = texts[locale];
    const other = locale === "en" ? "ms" : "en";
    const names = { language: t.Languages[locale], other: t.Languages[other], original: t.Languages[locale] };
    const main = page.getByRole("main");
    const title = `Bobo k3 ${locale} ${Date.now()}`;
    await approvedShelter(page, locale);
    const id = await saveInApi(page, locale);
    await expect(main.getByText(fill(t.DraftEditor.languageHint, names))).toBeVisible();
    await expect(main.getByRole("textbox")).toHaveCount(3);
    await editTitle(page, title, locale);
    await send(page, locale, title, id);

    const mod = await approveAsFood(browser, locale, title, async (item) => {
      await expect(item).toContainText(fill(t.Moderation.translation.failed, names));
    });
    await page.goto(`/${other}/campaigns/${id}`);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(title);
    const note = fill(texts[other].Campaign.originalOnly, { language: texts[other].Languages[locale] });
    await expect(page.locator(".campaign-translation")).toHaveText(note);
    await page.goto(`/${locale}/campaigns/${id}`);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(title);
    await expect(page.locator(".campaign-translation")).toHaveCount(0);
    expect(mod.errors()).toEqual([]);
  });
}
