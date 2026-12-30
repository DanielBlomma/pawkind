import { expect } from "@playwright/test";

import { test } from "../../b197/member";
import { expectSaved, openWithPerson } from "../../b197t/editor";
import { realPhoto } from "../../b197t/realPhoto";
import { shownPhotos } from "../../b197t/shown";
import { locales } from "../../b75/shelter";
import { proof } from "../../b12t-proof";
import { consoleErrors } from "../../consoleErrors";
import { largestPhoto } from "../files";
import { expectSamePhoto } from "../look";

// B-218 criterion 3: the limit of 6 MB for a request does not stop a photo of almost 5 MB.
for (const locale of locales) {
  test(`${locale}: a photo of one byte less than 5 MB saves, and shows after a reload and to a visitor`, async ({ page, own, browser }) => {
    test.setTimeout(120_000);
    const errors = consoleErrors(page);
    await openWithPerson(page, own, locale);
    await expectSaved(page, locale, await realPhoto(page, "jpeg", 800, 600, "cat"));
    const old = await shownPhotos(page);

    const photo = await largestPhoto(page);
    await expectSaved(page, locale, photo);
    await page.reload();
    const saved = await shownPhotos(page);
    for (const at of [0, 1]) {
      expect(saved[at].path).not.toBe(old[at].path);
      await expectSamePhoto(page, saved[at].path, photo);
    }

    const visitor = await (await browser.newContext()).newPage();
    const visitorErrors = consoleErrors(visitor);
    await visitor.goto(`/${locale}/shelter/${own}`);
    const hero = visitor.locator(".shelter-hero-photo");
    await expect(hero).toBeVisible();
    await expectSamePhoto(visitor, await hero.evaluate((el) => getComputedStyle(el).backgroundImage.slice(5, -2)), photo);
    await proof(visitor, locale === "en" ? "k3" : "k3-ms");
    await visitor.context().close();
    expect([...errors(), ...visitorErrors()]).toEqual([]);
  });
}
