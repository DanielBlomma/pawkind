import { expect } from "@playwright/test";

import { locales } from "../b12t";
import { test } from "../consoleErrors";
import { expectClear, fillRest } from "../b144t/checks";
import { form, next, open, photo } from "../b144t/form";
import { answers, settle } from "../b144t/hold";
import { realModel } from "../b144t/model";
import { saveAndCheck } from "../b144t/save";
import { shots, writeShots } from "../b144t/shots";
import { expectAnswers } from "./answer";

/**
 * B-173 criterion 4: with no suggestion (bicycle.jpg, also before B-173), one click selects Dog and one click changes it to
 * Cat. The saved Draft keeps Cat, also after a reload (the picture). b144t/k2-change has the change of a suggested type.
 */
for (const locale of locales) {
  test(`B173 K4 ${locale}: one click selects Dog, one click changes it to Cat, and the Draft keeps Cat`, async ({ page }) => {
    test.skip(!realModel(), "This test needs the real model files.");
    const f = form(page, locale);
    const bodies = answers(page);
    await open(f);
    await f.photoInput.setInputFiles(photo("bicycle.jpg"));
    await expectAnswers(bodies, [null]);
    await next(f, 2);
    await settle(page);
    await expectClear(f);
    await f.radio("dog").click();
    await expect(f.radio("dog")).toBeChecked();
    await f.radio("cat").click();
    await expect(f.radio("cat")).toBeChecked();
    await expect(f.radio("dog")).not.toBeChecked();
    await expect(f.hint).toHaveCount(0);
    await fillRest(f, "Pedal");
    await saveAndCheck(f, "Pedal", "cat");
    // The picture shows the dashboard after the reload, with the saved Draft "Pedal · Cat".
    const pictures = await shots(f, f.main.locator("li").first());
    // k4-1280: English. k4-390: Malay.
    writeShots("k4", pictures, locale === "en" ? 1280 : 390);
  });
}
