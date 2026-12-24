import { expect } from "@playwright/test";

import { locales } from "../b12t";
import { test } from "../consoleErrors";
import { expectSuggested, fillRest } from "./checks";
import { form, next, open, photo } from "./form";
import { realModel } from "./model";
import { saveAndCheck } from "./save";
import { shots, writeShots } from "./shots";

/** B-144 criterion 2: one click changes the suggested type, and the saved Draft keeps the choice of the shelter. */
for (const locale of locales) {
  test(`K2 ${locale}: one click changes the suggested cat to dog, and the saved Draft keeps dog`, async ({ page }) => {
    test.skip(!realModel(), "This test needs the real model files.");
    const f = form(page, locale);
    await open(f);
    await f.photoInput.setInputFiles(photo("cat.jpg"));
    await next(f, 2);
    await expectSuggested(f, "cat");
    await f.radio("dog").click();
    await expect(f.radio("dog")).toBeChecked();
    await expect(f.radio("cat")).not.toBeChecked();
    await expect(f.hint).toHaveCount(0);
    await expect(f.live).toHaveText("");
    const pictures = await shots(f, f.group);
    await fillRest(f, "Tiger");
    await saveAndCheck(f, "Tiger", "dog");
    if (locale === "en") writeShots("k2", pictures);
  });
}
