import { expect } from "@playwright/test";

import { consoleErrors } from "../../consoleErrors";
import { test } from "../../b197/member";
import { locales } from "../../b75/shelter";
import { photosOf } from "../../b197/upload";
import { expectRefused, expectSaved, openWithPerson } from "../editor";
import { realPhoto } from "../realPhoto";
import { shoot } from "../shoot";
import { shownPhotos } from "../shown";
import { pixelText } from "../words";

const tooLarge = [["jpeg", 5774, 4331], ["png", 7001, 5000], ["webp", 4001, 3250]] as const;

// B-197 criterion 3: a photo above the limit of its format gets the clear message at the shelter photo and at a team
// person, the old photo stays, and then a correct photo saves with no reload.
for (const locale of locales) {
  for (const [type, width, height] of tooLarge) {
    test(`${locale}: a ${type} of ${width} x ${height} gets the pixel message, and the old photo stays`, async ({ page, own }) => {
      test.setTimeout(120_000);
      const errors = consoleErrors(page);
      await openWithPerson(page, own, locale);
      await expectSaved(page, locale, await realPhoto(page, "jpeg", 1200, 900));
      const before = await shownPhotos(page);
      const stored = await photosOf(page, own);
      expect(before.map((photo) => photo.size)).toEqual([[1200, 900], [1200, 900]]);

      const large = await realPhoto(page, type, width, height);
      for (const at of [0, 1]) {
        await expectRefused(page, locale, at, large, 413, pixelText[locale]);
        if (type === "jpeg") await shoot(page, locale, at, pixelText[locale]);
      }
      expect(await shownPhotos(page)).toEqual(before);
      expect(await photosOf(page, own)).toEqual(stored);

      // The two controls still work with no reload.
      await expectSaved(page, locale, await realPhoto(page, "jpeg", 1600, 1200));
      const saved = await shownPhotos(page);
      expect(saved.map((photo) => photo.size)).toEqual([[1600, 1200], [1600, 1200]]);
      await page.reload();
      expect(await shownPhotos(page)).toEqual(saved);
      expect(errors().map((e) => /status of (\d+) .*\/photo$/.exec(e)?.[1])).toEqual(["413", "413"]);
    });
  }
}
