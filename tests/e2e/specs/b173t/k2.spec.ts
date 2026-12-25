import { locales } from "../b12t";
import { test } from "../consoleErrors";
import { expectSuggested } from "../b144t/checks";
import { form, next, open, photo, type Kind } from "../b144t/form";
import { answers } from "../b144t/hold";
import { realModel } from "../b144t/model";
import { shots, writeShots } from "../b144t/shots";
import { expectAnswers } from "./answer";

/** B-173 criterion 2: with the gate, a clear cat photo and a clear dog photo still select the correct type with the line. */
const photos: [string, Kind][] = [
  ["cat.jpg", "cat"],
  ["dog.jpg", "dog"],
];

for (const locale of locales) {
  for (const [file, kind] of photos) {
    test(`B173 K2 ${locale}: ${file} selects ${kind} with the suggested line`, async ({ page }) => {
      test.skip(!realModel(), "This test needs the real model files.");
      const f = form(page, locale);
      const bodies = answers(page);
      await open(f);
      await f.photoInput.setInputFiles(photo(file));
      await expectAnswers(bodies, [kind]);
      await next(f, 2);
      await expectSuggested(f, kind);
      const pictures = await shots(f, f.hint);
      // k2-1280: the English dog. k2-390: the Malay cat.
      if (locale === "en" && kind === "dog") writeShots("k2", pictures, 1280);
      if (locale === "ms" && kind === "cat") writeShots("k2", pictures, 390);
    });
  }
}
