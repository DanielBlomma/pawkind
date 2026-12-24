import { expect } from "@playwright/test";

import { test } from "../consoleErrors";
import { expectClear, fillRest } from "./checks";
import { form, next, open, photo } from "./form";
import { hold, reply, sent, settle } from "./hold";
import { saveAndCheck } from "./save";

/** B-144 criterion 3: with no suggestion the type stays required, as before B-144. */
test("K3 en: with no suggestion, Continue without a type gives the type error, as before", async ({ page }) => {
  const f = form(page, "en");
  const routes = await hold(page);
  await open(f);
  await f.photoInput.setInputFiles(photo("cat.jpg"));
  await sent(routes, 1);
  await routes[0].fulfill(reply(null));
  await next(f, 2);
  await settle(page);
  await expectClear(f);
  await fillRest(f, "Pip");
  await f.main.getByRole("button", { name: f.t.continue }).click();
  await expect(f.main.getByRole("alert").getByRole("link")).toHaveText([f.t.errors.speciesRequired]);
  await expect(f.group).toHaveAccessibleDescription(f.t.errors.speciesRequired);
  await f.radio("dog").check();
  await saveAndCheck(f, "Pip", "dog");
});
