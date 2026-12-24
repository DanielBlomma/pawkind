import { expect } from "@playwright/test";

import { locales, texts } from "../../b19/login";
import { saveInApi } from "../../b22/steps";
import { stored } from "../../b22t/db";
import { test } from "../../b66/restore";
import { stubDraft, titleOf, writeParts } from "../stub";

/** B-66 criterion 1: the shelter selects its place once. The next campaign has no place step. */
for (const locale of locales) {
  test(`${locale}: a shelter with a place sees no place step`, async ({ page }) => {
    test.setTimeout(120_000);
    const t = texts[locale].DraftEditor;
    const main = page.getByRole("main");
    const place = main.getByLabel(t.placeLabel);
    const first = await stubDraft(page, locale, titleOf("Stubfail", locale));
    await place.selectOption("johor");
    await main.getByRole("button", { name: t.send }).click();
    await expect(page).toHaveURL(`/${locale}/shelters`);
    expect(stored(first).status).toBe("in_review");

    const second = await saveInApi(page, locale);
    await writeParts(page, locale, titleOf("Stubfail", locale));
    await expect(main.getByRole("button", { name: t.send })).toBeVisible();
    await expect(place).toHaveCount(0);
    await main.getByRole("button", { name: t.send }).click();
    await expect(page).toHaveURL(`/${locale}/shelters`);
    expect(stored(second).status).toBe("in_review");
  });
}
