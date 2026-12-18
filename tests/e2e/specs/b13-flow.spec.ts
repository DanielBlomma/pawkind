import { expect, test } from "@playwright/test";

import { fillSteps, luna, saveDraft } from "./b12t-flow";
import { locales, noConsoleErrors, texts } from "./b12t";
import { lunaParts as edited } from "./b13-seed";

/** B-13 criteria 2 to 5: edit, see the facts, preview, then Approve and publish. */
for (const locale of locales) {
  test(`${locale}: the shelter edits each part, sees the preview, approves and publishes`, async ({ page }) => {
    const t = texts[locale].DraftEditor;
    const checkConsole = noConsoleErrors(page);
    const main = page.getByRole("main");
    await fillSteps(page, locale);
    await saveDraft(page, locale);
    await main.getByRole("link", { name: t.editLink }).click();
    await expect(main.getByRole("heading", { level: 1 })).toHaveText(t.editTitle);
    await expect(main.getByLabel(t.parts.need)).toHaveAccessibleDescription(new RegExp(luna.care));
    await expect(main.getByLabel(t.parts.story)).toHaveAccessibleDescription(new RegExp(luna.age));
    await expect(main.getByRole("heading", { level: 2, name: t.suggestion })).toHaveCount(2);
    await expect(main.getByRole("listitem")).toHaveText(Object.values(t.tips));
    await expect(main.getByRole("button", { name: t.approve })).toHaveCount(0);
    for (const part of ["title", "story", "need"] as const) await main.getByLabel(t.parts[part]).fill(edited[part]);
    await main.getByRole("button", { name: t.preview }).click();
    await expect(main.getByRole("heading", { level: 1 })).toHaveText(t.previewTitle);
    await expect(main.getByRole("article").getByRole("heading", { level: 2 })).toHaveText(edited.title);
    await expect(main.getByRole("article")).toContainText(edited.need);
    await main.getByRole("button", { name: t.approve }).click();
    await expect(page).toHaveURL(`/${locale}/shelters/demo`);
    const card = main.getByRole("listitem").filter({ hasText: edited.title });
    await expect(card).toContainText(texts[locale].Shelter.status.published);
    checkConsole();
  });
}
