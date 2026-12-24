import { expect } from "@playwright/test";

import { photo } from "../../b12t";
import { locales, texts } from "../../b19/login";
import { cardOf } from "../../b22/editor";
import { stored } from "../../b22t/db";
import { pictures } from "../../b22t/picture";
import { test } from "../../b66/restore";
import { removePhotos } from "../db";
import { draftWithTitle } from "../steps";

/** B-66 criterion 1: a campaign without the place or a photo stays a draft, and the shelter reads each missing part. */
for (const locale of locales) {
  test(`${locale}: no place and no photo: nothing goes to the moderator, and the page names what is missing`, async ({ page }) => {
    const t = texts[locale];
    const main = page.getByRole("main");
    const title = `Kiki k1 ${locale} ${Date.now()}`;
    const id = await draftWithTitle(page, locale, title);
    removePhotos(id);
    await page.reload();
    await main.getByRole("button", { name: t.DraftEditor.preview }).click();
    await main.getByRole("button", { name: t.DraftEditor.send }).click();
    const alert = main.getByRole("alert");
    await expect(alert).toContainText(t.OwnCampaign.incomplete);
    await expect(alert.getByRole("listitem")).toHaveText([t.OwnCampaign.missing.place, t.OwnCampaign.missing.photo]);
    expect(stored(id).status).toBe("draft");
    if (locale === "en") await pictures(page, "k1");

    await main.getByLabel(t.DraftEditor.placeLabel).selectOption("penang");
    await main.getByLabel(t.NewCampaign.photoLabel).setInputFiles(await photo(page));
    await expect(main.getByRole("article").getByRole("img")).toHaveAttribute("src", new RegExp(`/campaigns/${id}/photos/`));
    await main.getByRole("button", { name: t.DraftEditor.send }).click();
    await expect(page).toHaveURL(`/${locale}/shelters`);
    await expect(cardOf(page, title)).toContainText(t.Shelter.status.inReview);
    expect(stored(id).status).toBe("in_review");
  });
}
