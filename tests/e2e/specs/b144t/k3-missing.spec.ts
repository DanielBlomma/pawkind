import { expect } from "@playwright/test";

import { test } from "../consoleErrors";
import { expectClear, fillRest } from "./checks";
import { form, next, open, photo } from "./form";
import { answers, noSuggestion, settle } from "./hold";
import { noModel } from "./model";
import { saveAndCheck } from "./save";

/** B-144 criterion 3: the API started without the model files gives no suggestion, also for a clear cat photo. */
test("K3 en: with no model, the cat photo gives no type, and the form works as before", async ({ page }) => {
  test.skip(!noModel(), "This test needs an API that started with SPECIES_MANIFEST_PATH at a missing file.");
  const f = form(page, "en");
  const bodies = answers(page);
  await open(f);
  await f.photoInput.setInputFiles(photo("cat.jpg"));
  await expect.poll(() => bodies).toEqual(noSuggestion);
  await next(f, 2);
  await settle(page);
  await expectClear(f);
  await fillRest(f, "Pip");
  await f.radio("cat").check();
  await saveAndCheck(f, "Pip", "cat");
});
