import { expect } from "@playwright/test";

import { locales, stepText } from "../b12t";
import { editor } from "../b180/editor";
import { test } from "../consoleErrors";
import { expectNotSaved, toText } from "./flow";
import { expectStep3, shown } from "./screen";
import { fillStorage, freeStorage } from "./storage";
import { expectOneDraft, tabData } from "./tab";
import { parts, typed } from "./words";

/** The localStorage and the sessionStorage are full: the page shows the error and keeps the text in its fields. */
for (const locale of locales) {
  const { story } = typed[locale];
  test(`${locale}: with a full tab storage also, the page shows the error and does not crash`, async ({ page }) => {
    const { main, field } = editor(page, locale);
    await page.goto(`/${locale}/shelters/new`);
    await fillStorage(page, "localStorage");
    await fillStorage(page, "sessionStorage");
    await toText(page, locale);
    for (const part of parts) await field(part).fill(typed[locale][part]);
    await expectNotSaved(page, locale);
    await expectStep3(page, locale, story);
    expect((await shown(page, locale)).text).toEqual(Object.values(typed[locale]));
    expect(await tabData(page)).toEqual({});

    await freeStorage(page, "localStorage");
    await field("story").fill(`${story} 2`);
    await expect(page).toHaveURL(/\/shelters\/drafts\//);
    await expectOneDraft(page, locale, `${story} 2`);
  });

  test(`${locale}: a reload with a full tab storage opens an empty form and does not crash`, async ({ page }) => {
    const { main } = editor(page, locale);
    await page.goto(`/${locale}/shelters/new`);
    await fillStorage(page, "localStorage");
    await fillStorage(page, "sessionStorage");
    await toText(page, locale);
    await expectNotSaved(page, locale);
    await page.reload();
    await expect(main.getByRole("heading", { level: 1 })).toContainText(stepText(locale, 1));
  });
}
