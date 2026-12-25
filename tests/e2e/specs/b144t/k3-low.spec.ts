import { expect } from "@playwright/test";

import { photo as flatPhoto } from "../b12t";
import { test } from "../consoleErrors";
import { expectClear, fillRest } from "./checks";
import { form, next, open, photo } from "./form";
import { answers, noSuggestion, settle } from "./hold";
import { realModel } from "./model";
import { saveAndCheck } from "./save";
import { shots, writeShots } from "./shots";

/** B-144 criterion 3, low confidence with the real model: photos that are not an animal give no suggestion. */
for (const file of ["apple.jpg", "bicycle.jpg", "flat.png"]) {
  test(`K3 en: ${file} has a low confidence, so nothing is selected and the form works as before`, async ({ page }) => {
    test.skip(!realModel(), "This test needs the real model files.");
    const f = form(page, "en");
    const bodies = answers(page);
    await open(f);
    await f.photoInput.setInputFiles(file === "flat.png" ? await flatPhoto(page) : photo(file));
    await expect.poll(() => bodies).toEqual(noSuggestion);
    await next(f, 2);
    await settle(page);
    await expectClear(f);
    const pictures = await shots(f, f.group);
    await fillRest(f, "Pip");
    await f.radio("cat").check();
    await saveAndCheck(f, "Pip", "cat");
    if (file === "apple.jpg") writeShots("k3", pictures);
  });
}
