import { readFileSync } from "node:fs";

import { expect } from "@playwright/test";

import { test } from "../consoleErrors";
import { expectSeen } from "../b122t/see";
import { expectClear, fillRest } from "../b144t/checks";
import { form, next, open, photo } from "../b144t/form";
import { answers, settle } from "../b144t/hold";
import { realModel } from "../b144t/model";
import { saveAndCheck } from "../b144t/save";
import { expectAnswers, requests } from "./answer";

const cat = readFileSync(new URL("../b144t/photos/cat.jpg", import.meta.url));
const broken = [
  ["the first half of a JPEG", cat.subarray(0, cat.length / 2)],
  ["bytes that are not a photo", Buffer.from("not a photo ".repeat(200))],
] as const;

/** B-173 edge case: a broken file gives the photo error and no request. Then a car photo, one click, and a saved Draft. */
for (const [what, buffer] of broken) {
  test(`B173 edge en: ${what} gives the photo error, and the form still works`, async ({ page }) => {
    test.skip(!realModel(), "This test needs the real model files.");
    const f = form(page, "en");
    const bodies = answers(page);
    const sent = requests(page);
    await open(f);
    await f.photoInput.setInputFiles({ name: "broken.jpg", mimeType: "image/jpeg", buffer });
    await expect(f.main.locator("#nc-photo-error")).toHaveText(f.t.errors.photoType);
    await expectSeen(f.main.locator("#nc-photo-error"));
    await expect(f.main.getByRole("img", { name: f.t.photoPreview })).toHaveCount(0);
    await page.waitForTimeout(1000);
    expect(sent).toEqual([]);
    await f.photoInput.setInputFiles(photo("car.jpg"));
    await expectAnswers(bodies, [null]);
    await next(f, 2);
    await settle(page);
    await expectClear(f);
    await f.radio("dog").click();
    await fillRest(f, "Byte");
    await saveAndCheck(f, "Byte", "dog");
  });
}
