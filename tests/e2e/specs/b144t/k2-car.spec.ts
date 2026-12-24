import { test } from "../consoleErrors";
import { expectSuggested, fillRest } from "./checks";
import { form, next, open, photo } from "./form";
import { realModel } from "./model";
import { saveAndCheck } from "./save";

/**
 * A photo that is not an animal can get a suggestion: the model knows only cat and dog (the car gives dog 0.94). The
 * shelter changes it with one click, and the saved Draft keeps the choice of the shelter.
 */
test("K2 en: the car photo gives dog, one click changes it to cat, and the saved Draft keeps cat", async ({ page }) => {
  test.skip(!realModel(), "This test needs the real model files.");
  const f = form(page, "en");
  await open(f);
  await f.photoInput.setInputFiles(photo("car.jpg"));
  await next(f, 2);
  await expectSuggested(f, "dog");
  await f.radio("cat").click();
  await fillRest(f, "Bumper");
  await saveAndCheck(f, "Bumper", "cat");
});
