import { locales } from "../b12t";
import { test } from "../consoleErrors";
import { expectClear } from "../b144t/checks";
import { form, next, open, photo } from "../b144t/form";
import { answers, settle } from "../b144t/hold";
import { realModel } from "../b144t/model";
import { shots, writeShots } from "../b144t/shots";
import { expectAnswers } from "./answer";

/** B-173 criterion 1: with the real model and gate, a car photo and a sofa photo give no type and no "suggested" line. */
for (const locale of locales) {
  for (const file of ["car.jpg", "sofa.jpg"]) {
    test(`B173 K1 ${locale}: ${file} gives no type and no suggested line`, async ({ page }) => {
      test.skip(!realModel(), "This test needs the real model files.");
      const f = form(page, locale);
      const bodies = answers(page);
      await open(f);
      await f.photoInput.setInputFiles(photo(file));
      await expectAnswers(bodies, [null]);
      await next(f, 2);
      await settle(page);
      await expectClear(f);
      const pictures = await shots(f, f.group);
      // k1-1280: the English car. k1-390: the Malay sofa.
      if (locale === "en" && file === "car.jpg") writeShots("k1", pictures, 1280);
      if (locale === "ms" && file === "sofa.jpg") writeShots("k1", pictures, 390);
    });
  }
}
