import { readFileSync } from "node:fs";

import { expect } from "@playwright/test";

import { test } from "../../b197/member";
import { savedText } from "../../b197t/editor";
import { fileText } from "../../b197t/words";
import { openEdit } from "../../b75/edit";
import { locales } from "../../b75/shelter";
import { consoleErrors } from "../../consoleErrors";
import { grow, selectPhoto } from "../photo";
import { MB } from "../send";
import { shoot } from "../shoot";

const buffer = readFileSync(new URL("../../../../../ml/species-gate/test/cat.jpg", import.meta.url));
const cat = { name: "cat.jpg", mimeType: "image/jpeg", buffer };

// B-226 criterion 2: the web app refuses a file above 6 MB from the form. The member sees the usual message, and a
// normal photo saves immediately after it.
for (const locale of locales) {
  test(`${locale}: a photo of 7 MB and one of 30 MB get the usual message, then a normal photo is saved`, async ({ page, own }) => {
    const errors = consoleErrors(page);
    await openEdit(page, `/${locale}/shelter/${own}?edit=1`, locale);
    const status = page.locator("#edit-photo-status");
    for (const size of [7 * MB, 30 * MB]) {
      expect(await selectPhoto(page, locale, grow(cat, size))).toEqual({ status: 413, json: { detail: "Too large" } });
      await expect(status).toHaveText(fileText[locale]);
      await shoot(page, `k3-above-${locale}`, status);
      expect((await selectPhoto(page, locale, cat)).status).toBe(200);
      await expect(status).toHaveText(savedText[locale]);
    }
    expect(errors().map((error) => /status of (\d+) .*\/photo$/.exec(error)?.[1])).toEqual(["413", "413"]);
  });
}
