import { expect } from "@playwright/test";

import { locales } from "../../b19/login";
import { approvedShelter } from "../../b22/steps";
import { stored } from "../../b22t/db";
import { editorId } from "../../b22t/editor";
import { saveDraft } from "../../b28/steps";
import { test } from "../../b66/restore";
import { editor } from "../editor";
import { expectSaved } from "../saved";
import { panelOf, typesAndAccepts } from "../suggestions";

/** B-180 criterion 2 for an approved shelter without a Gemini key: the template texts, also after a reload. */
for (const locale of locales) {
  test(`${locale}: K2 the API draft without a model key has the template suggestions`, async ({ page }) => {
    test.setTimeout(90_000);
    const { t, panel } = panelOf(page, locale);
    await approvedShelter(page, locale);
    await saveDraft(page, locale);
    const id = await editorId(page, locale);
    const ready = () => expect(panel.getByText(t.template)).toHaveCount(2);
    const { own, text } = await typesAndAccepts(page, locale, ready);
    await expectSaved(page, locale);
    expect(stored(id).revisions.at(-1)?.[1].parts.story).toBe(text);

    await panel.getByRole("button", { name: t.back }).click();
    await expect(editor(page, locale).field("story")).toHaveValue(own);
    await expectSaved(page, locale);
    await page.reload();
    await typesAndAccepts(page, locale, ready);
  });
}
