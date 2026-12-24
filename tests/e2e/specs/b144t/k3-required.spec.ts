import { expect } from "@playwright/test";

import { test } from "../consoleErrors";
import { fillRest } from "./checks";
import { form, next, open, photo } from "./form";
import { reply, settle } from "./hold";
import { saveAndCheck } from "./save";

/**
 * B-144 criterion 3: with no suggestion the type stays required, as before B-144. The test does not wait for a
 * request, so it also runs on the form from before B-144.
 */
test("K3 en: with no suggestion, Continue without a type gives the type error, as before", async ({ page }) => {
  const f = form(page, "en");
  await page.route("**/api/species/suggestion", (route) => route.fulfill(reply(null)));
  await open(f);
  await f.photoInput.setInputFiles(photo("cat.jpg"));
  await next(f, 2);
  await settle(page);
  // No live region check: the form from before B-144 has none.
  await expect(f.radio("cat")).not.toBeChecked();
  await expect(f.radio("dog")).not.toBeChecked();
  await expect(f.hint).toHaveCount(0);
  await fillRest(f, "Pip");
  await f.main.getByRole("button", { name: f.t.continue }).click();
  await expect(f.main.getByRole("alert").getByRole("link")).toHaveText([f.t.errors.speciesRequired]);
  await expect(f.group).toHaveAccessibleDescription(f.t.errors.speciesRequired);
  await f.radio("dog").check();
  await saveAndCheck(f, "Pip", "dog");
});
