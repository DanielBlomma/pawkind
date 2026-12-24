import { expect } from "@playwright/test";

import { locales, texts } from "../../b19/login";
import { approvedShelter, saveInApi } from "../../b22/steps";
import { pictures } from "../../b22t/picture";
import { removePhotos } from "../../b66/db";
import { test } from "../../b66/restore";
import { sendAfterReload } from "../reload";
import { notSent, queueIds } from "../sent";
import { source, writeParts } from "../stub";

/** B-66 criterion 1: no story, then no place, then no photo. Each time a text names it, and nothing is sent. */
for (const locale of locales) {
  test(`${locale}: each missing part shows as text, and the campaign stays a draft`, async ({ page, browser }) => {
    test.setTimeout(120_000);
    const t = texts[locale];
    const main = page.getByRole("main");
    const send = main.getByRole("button", { name: t.DraftEditor.send });
    const missing = main.getByRole("alert").getByRole("listitem");
    const title = `Kiki k1 ${locale} ${Date.now()}`;
    await approvedShelter(page, locale);
    const id = await saveInApi(page, locale);
    await writeParts(page, locale, title, { ...source[locale], story: "   " });
    await expect(main.getByRole("link", { name: t.DraftEditor.errors.required.story })).toBeVisible();
    await expect(send).toHaveCount(0);
    notSent(id);

    await writeParts(page, locale, title);
    await send.click();
    await expect(missing).toHaveText([t.OwnCampaign.missing.place]);
    notSent(id);
    if (locale === "en") await pictures(page, "k1");

    removePhotos(id);
    await page.reload();
    await main.getByRole("button", { name: t.DraftEditor.preview }).click();
    await main.getByLabel(t.DraftEditor.placeLabel).selectOption("penang");
    await send.click();
    await expect(missing).toHaveText([t.OwnCampaign.missing.photo]);
    notSent(id);
    expect(await queueIds(browser)).not.toContain(id);

    await sendAfterReload(page, locale, id);
  });
}
