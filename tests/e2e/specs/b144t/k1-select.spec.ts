import { expect } from "@playwright/test";

import { locales } from "../b12t";
import { test } from "../consoleErrors";
import { expectSuggested } from "./checks";
import { form, next, open, photo, type Kind } from "./form";
import { realModel } from "./model";
import { shots, writeShots } from "./shots";

/** B-144 criterion 1: a clear cat photo and a clear dog photo select the correct type, with the real model. */
const photos: [string, Kind][] = [
  ["cat.jpg", "cat"],
  ["dog.jpg", "dog"],
];

for (const locale of locales) {
  for (const [file, kind] of photos) {
    test(`K1 ${locale}: ${file} selects ${kind} with the suggested line`, async ({ page }) => {
      test.skip(!realModel(), "This test needs the real model files.");
      const f = form(page, locale);
      await open(f);
      const request = page.waitForRequest("**/api/species/suggestion");
      await f.photoInput.setInputFiles(photo(file));
      expect((await request).method()).toBe("POST");
      await next(f, 2);
      await expectSuggested(f, kind);
      const pictures = await shots(f, f.hint);
      // k1-1280: the English dog. k1-390: the Malay cat.
      if (locale === "en" && kind === "dog") writeShots("k1", pictures, 1280);
      if (locale === "ms" && kind === "cat") writeShots("k1", pictures, 390);
    });
  }
}
