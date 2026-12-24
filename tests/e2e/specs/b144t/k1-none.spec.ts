import { expect } from "@playwright/test";

import { locales } from "../b12t";
import { test } from "../consoleErrors";
import { expectClear, fillRest } from "./checks";
import { form, next, open, photo, type Kind } from "./form";
import { answers, noSuggestion, settle } from "./hold";
import { realModel } from "./model";
import { saveAndCheck } from "./save";
import { shots, writeShots } from "./shots";

/**
 * B-173 criteria 1 and 4, with the real model: the gate says that a car or a sofa is not a cat or a dog, thus the API
 * gives no suggestion. The form selects no type and shows no line. One click selects a type, and the Draft keeps it.
 */
const photos: [string, Kind][] = [
  ["car.jpg", "dog"],
  ["sofa.jpg", "cat"],
];

for (const locale of locales) {
  for (const [file, kind] of photos) {
    test(`K1 ${locale}: ${file} gives no type and no suggested line, and one click selects ${kind}`, async ({ page }) => {
      test.skip(!realModel(), "This test needs the real model files.");
      const f = form(page, locale);
      const bodies = answers(page);
      await open(f);
      await f.photoInput.setInputFiles(photo(file));
      await expect.poll(() => bodies).toEqual(noSuggestion);
      await next(f, 2);
      await settle(page);
      await expectClear(f);
      const pictures = await shots(f, f.group);
      await f.radio(kind).click();
      await expect(f.radio(kind)).toBeChecked();
      await expect(f.hint).toHaveCount(0);
      await fillRest(f, "Bumper");
      await saveAndCheck(f, "Bumper", kind);
      // none-1280: the English car. none-390: the Malay sofa.
      if (locale === "en" && file === "car.jpg") writeShots("none", pictures, 1280);
      if (locale === "ms" && file === "sofa.jpg") writeShots("none", pictures, 390);
    });
  }
}
