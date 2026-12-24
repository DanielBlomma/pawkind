import { expect } from "@playwright/test";

import { test } from "../consoleErrors";
import { expectSuggested, fillRest } from "./checks";
import { form, next, open, photo } from "./form";
import { hold, reply, sent, settle } from "./hold";
import { saveAndCheck } from "./save";

/** B-144 edge case, a slow answer: the shelter continues during the wait. */
test("Edge en: during a slow answer the shelter types, and the late cat keeps the focus and the text", async ({ page }) => {
  const f = form(page, "en");
  const routes = await hold(page);
  await open(f);
  await f.photoInput.setInputFiles(photo("cat.jpg"));
  await sent(routes, 1);
  await next(f, 2);
  const name = f.main.getByLabel(f.t.animalNameLabel);
  await name.fill("Mil");
  await page.waitForTimeout(2000);
  await routes[0].fulfill(reply("cat"));
  await expectSuggested(f, "cat");
  await expect(name).toBeFocused();
  await page.keyboard.type("o");
  await expect(name).toHaveValue("Milo");
});

test("Edge en: a type that the shelter selects during the wait stays after an answer with the other type", async ({ page }) => {
  const f = form(page, "en");
  const routes = await hold(page);
  await open(f);
  await f.photoInput.setInputFiles(photo("cat.jpg"));
  await sent(routes, 1);
  await next(f, 2);
  await f.radio("dog").click();
  await routes[0].fulfill(reply("cat"));
  await settle(page);
  await expect(f.radio("dog")).toBeChecked();
  await expect(f.radio("cat")).not.toBeChecked();
  await expect(f.hint).toHaveCount(0);
  await expect(f.live).toHaveText("");
  await fillRest(f, "Milo");
  await saveAndCheck(f, "Milo", "dog");
});
