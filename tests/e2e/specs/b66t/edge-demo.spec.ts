import { expect } from "@playwright/test";

import { locales, texts } from "../b19/login";
import { openDraft } from "../b13t";
import { test } from "../consoleErrors";

/** B-66: the demo shelter stays as it was: no language hint, no place step, no send; Approve and publish in the tab. */
for (const locale of locales) {
  test(`${locale}: the demo shelter still approves and publishes in the tab`, async ({ page }) => {
    const t = texts[locale];
    const main = page.getByRole("main");
    await openDraft(page, locale);
    await expect(main.getByText(t.DraftEditor.languageHint.split("{")[0])).toHaveCount(0);
    await main.getByRole("button", { name: t.DraftEditor.preview }).click();
    await expect(main.getByRole("button", { name: t.DraftEditor.send })).toHaveCount(0);
    await expect(main.getByLabel(t.DraftEditor.placeLabel)).toHaveCount(0);
    await main.getByRole("button", { name: t.DraftEditor.approve }).click();
    await expect(page).toHaveURL(`/${locale}/shelters/demo`);
    await expect(main.getByRole("listitem").filter({ hasText: "Luna" }).first()).toContainText(t.Shelter.status.published);
  });
}
