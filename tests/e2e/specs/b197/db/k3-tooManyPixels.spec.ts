import { expect } from "@playwright/test";

import { openEdit } from "../../b75/edit";
import { locales } from "../../b75/shelter";
import { addPerson } from "../../b75/team";
import { heroShot } from "../../b94t/proof";
import { consoleErrors } from "../../consoleErrors";
import { test } from "../member";
import { expectRefused, expectSaved } from "../refuse";

// B-197 criteria 3 and 4: the shelter photo and the photo of a team person, with the real API.
for (const locale of locales) {
  test(`${locale}: too many pixels has its own message, and then a 12 megapixel photo saves`, async ({ page, own }) => {
    test.setTimeout(120_000);
    const errors = consoleErrors(page);
    await openEdit(page, `/en/shelter/${own}?edit=1`);
    await addPerson(page, "Vet", "Aina");
    await openEdit(page, `/${locale}/shelter/${own}?edit=1`, locale);
    await expectSaved(page, locale, own, 640, 480);
    await expectRefused(page, locale, own);
    for (const width of [1280, 390]) {
      await page.setViewportSize({ width, height: 900 });
      await heroShot(page, locale === "en" ? "k3" : "k3-ms");
    }
    await expectSaved(page, locale, own, 4000, 3000);
    expect(errors().map((e) => /status of (\d+) .*\/photo$/.exec(e)?.[1])).toEqual(Array(6).fill("413"));
  });
}
