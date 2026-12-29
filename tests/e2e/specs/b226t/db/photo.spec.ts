import { expect } from "@playwright/test";

import { test } from "../../b197/member";
import { savedText } from "../../b197t/editor";
import { fileText } from "../../b197t/words";
import { bigPhoto } from "../../b205t/photo";
import { expectOwnPhoto } from "../../b205t/same";
import { openEdit } from "../../b75/edit";
import { locales } from "../../b75/shelter";
import { consoleErrors } from "../../consoleErrors";
import { grow, selectPhoto } from "../photo";
import { MB } from "../send";
import { shoot } from "../shoot";

// B-226 criterion 3: a photo of almost 5 MB is saved. A photo between 5 MB and 6 MB comes to the API, which refuses it.
for (const locale of locales) {
  test(`${locale}: a photo of almost 5 MB is saved, and one of 5.5 MB gets the usual message`, async ({ page, own }) => {
    test.setTimeout(120_000);
    const errors = consoleErrors(page);
    await openEdit(page, `/${locale}/shelter/${own}?edit=1`, locale);
    const [cat, dog] = [await bigPhoto(page, "cat"), await bigPhoto(page, "dog")];
    const status = page.locator("#edit-photo-status");

    expect((await selectPhoto(page, locale, grow(cat, 5 * MB - 1000))).status()).toBe(200);
    await expect(status).toHaveText(savedText[locale]);
    await expectOwnPhoto(page, cat, dog);
    await shoot(page, locale === "en" ? "k3" : "k3-ms", page.locator(".shelter-hero-photo"));

    const refused = await selectPhoto(page, locale, grow(dog, 5.5 * MB));
    expect([refused.status(), await refused.json()]).toEqual([413, { detail: "File too large: the maximum is 5 MB" }]);
    await expect(status).toHaveText(fileText[locale]);
    await shoot(page, `k3-refused-${locale}`, status);
    await expectOwnPhoto(page, cat, dog);
    expect(errors().map((error) => /status of (\d+) .*\/photo$/.exec(error)?.[1])).toEqual(["413"]);
  });
}
