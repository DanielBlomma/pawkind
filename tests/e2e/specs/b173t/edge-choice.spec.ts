import { expect } from "@playwright/test";

import { test } from "../consoleErrors";
import { expectClear } from "../b144t/checks";
import { form, next, open, photo } from "../b144t/form";
import { answers, settle } from "../b144t/hold";
import { realModel } from "../b144t/model";
import { expectAnswers, requests } from "./answer";

/** B-173 edge case: the shelter selects Cat after a car photo, then adds a dog photo. The choice of the shelter stays. */
test("B173 edge en: after the shelter selects Cat, a dog photo sends no request and Cat stays", async ({ page }) => {
  test.skip(!realModel(), "This test needs the real model files.");
  const f = form(page, "en");
  const bodies = answers(page);
  const sent = requests(page);
  await open(f);
  await f.photoInput.setInputFiles(photo("car.jpg"));
  await expectAnswers(bodies, [null]);
  await next(f, 2);
  await settle(page);
  await expectClear(f);
  await f.radio("cat").click();
  await f.main.getByRole("button", { name: f.t.back }).click();
  await f.photoInput.setInputFiles(photo("dog.jpg"));
  await page.waitForTimeout(1500);
  expect(sent).toEqual(["POST"]);
  await next(f, 2);
  await settle(page);
  await expect(f.radio("cat")).toBeChecked();
  await expect(f.radio("dog")).not.toBeChecked();
  await expect(f.hint).toHaveCount(0);
  await expect(f.live).toHaveText("");
});
