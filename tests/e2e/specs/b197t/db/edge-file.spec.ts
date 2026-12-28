import { expect } from "@playwright/test";

import { file } from "../../b94t/edit";
import { consoleErrors } from "../../consoleErrors";
import { test } from "../../b197/member";
import { locales } from "../../b75/shelter";
import { expectRefused, expectSaved, openWithPerson } from "../editor";
import { realPhoto } from "../realPhoto";
import { shownPhotos } from "../shown";
import { gif } from "../wrongFile";
import { fileText } from "../words";

// B-197: a file above 5 MB, a wrong type and a broken photo keep their earlier message, and the old photo stays.
for (const locale of locales) {
  test(`${locale}: a wrong file keeps the message of before`, async ({ page, own }) => {
    const errors = consoleErrors(page);
    await openWithPerson(page, own, locale);
    const good = await realPhoto(page, "jpeg", 1200, 900);
    await expectSaved(page, locale, good);
    const before = await shownPhotos(page);
    const above5MB = { ...good, buffer: Buffer.concat([good.buffer, Buffer.alloc(5 * 1024 * 1024)]) };
    const broken = { ...good, buffer: good.buffer.subarray(0, good.buffer.length / 2) };
    for (const at of [0, 1]) {
      await expectRefused(page, locale, at, above5MB, 413, fileText[locale]);
      await expectRefused(page, locale, at, gif(file("photo.gif")), 415, fileText[locale]);
      await expectRefused(page, locale, at, broken, 422, fileText[locale]);
    }
    expect(await shownPhotos(page)).toEqual(before);
    const statuses = errors().map((e) => /status of (\d+) .*\/photo$/.exec(e)?.[1]);
    expect(statuses).toEqual(["413", "415", "422", "413", "415", "422"]);
  });
}
