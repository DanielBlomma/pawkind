import { expect } from "@playwright/test";

import { proof } from "../../b12t-proof";
import { test } from "../../b197/member";
import { placesOf } from "../../b197/places";
import { photosOf } from "../../b197/upload";
import { expectSaved, openWithPerson } from "../../b197t/editor";
import { realPhoto } from "../../b197t/realPhoto";
import { shownPhotos } from "../../b197t/shown";
import { fileText } from "../../b197t/words";
import { locales } from "../../b75/shelter";
import { consoleErrors } from "../../consoleErrors";
import { expectEachRefused } from "../refused";

// B-218 criterion 4: a photo between 5 MB and 6 MB keeps its answer and its message, and the old photo stays.
for (const locale of locales) {
  test(`${locale}: a photo between 5 MB and 6 MB gets the message of before`, async ({ page, own }) => {
    test.setTimeout(120_000);
    const errors = consoleErrors(page);
    await openWithPerson(page, own, locale);
    const good = await realPhoto(page, "jpeg", 1200, 900);
    await expectSaved(page, locale, good);
    const [shown, stored] = [await shownPhotos(page), await photosOf(page, own)];

    for (const [at, place] of placesOf(page, locale).entries()) {
      await expectEachRefused(page, place, good, fileText[locale]);
      if (at === 0) await proof(page, locale === "en" ? "k4" : "k4-ms");
    }
    expect(await photosOf(page, own)).toEqual(stored);
    await page.reload();
    expect(await shownPhotos(page)).toEqual(shown);

    await expectSaved(page, locale, good);
    expect(errors().map((e) => /status of (\d+) .*\/photo$/.exec(e)?.[1])).toEqual(Array(6).fill("413"));
  });
}
