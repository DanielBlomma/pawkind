import { expect } from "@playwright/test";

import { proof } from "../../b12t-proof";
import { texts } from "../../b19/login";
import { cardOf } from "../../b22/editor";
import { approvedShelter } from "../../b22/steps";
import { stored } from "../../b22t/db";
import { editorId } from "../../b22t/editor";
import { test } from "../../b66/restore";
import { editor, fillLuna } from "../editor";
import { savesAndReloads } from "../reloads";
import { saveStatus } from "../saved";

/** B-180 criterion 3 for an approved shelter: the API has the draft and its text. */
for (const [locale, width] of [["en", 1280], ["ms", 390]] as const) {
  test(`${locale} ${width}: K3 the API draft saves automatically, and a reload keeps the text`, async ({ page }) => {
    const { t, main, field } = editor(page, locale);
    await page.setViewportSize({ width, height: 900 });
    await approvedShelter(page, locale);
    await main.getByRole("link", { name: t.NewCampaign.title }).click();
    await fillLuna(page, locale);
    const id = await editorId(page, locale);
    await expect(saveStatus(page)).toHaveCount(0);
    const text = await savesAndReloads(page, locale);
    expect(stored(id).revisions.at(-1)?.[1].parts.story).toBe(text);
    await proof(page, `k3-member-${locale}`, [width]);

    // The link waits for the last save. Back of the browser shows the newest text, not the first answer of the page.
    await field("title").fill("Luna sees");
    await main.getByRole("link", { name: t.DraftEditor.backToDashboard }).click();
    await expect(cardOf(page, "Luna sees")).toBeVisible();
    await expect(main.getByRole("listitem")).toHaveCount(1);
    await page.goBack();
    await expect(field("title")).toHaveValue("Luna sees");
    expect(texts[locale].DraftEditor.editTitle).toBe(await main.getByRole("heading", { level: 1 }).innerText());
  });
}
