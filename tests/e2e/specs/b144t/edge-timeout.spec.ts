import { expect } from "@playwright/test";

import { test } from "../consoleErrors";
import { expectClear, fillRest } from "./checks";
import { form, next, open, photo } from "./form";
import { hold, reply, sent, settle } from "./hold";
import { saveAndCheck } from "./save";

/** B-144 edge case: with no answer in 5 s the browser stops the request, and a cat answer after it does not count. */
test("Edge en: no answer in 5 s stops the request, nothing is selected, and the form saves", async ({ page }) => {
  const f = form(page, "en");
  const routes = await hold(page);
  await open(f);
  const failed = page.waitForEvent("requestfailed", { predicate: (r) => r.url().endsWith("/api/species/suggestion"), timeout: 10_000 });
  await f.photoInput.setInputFiles(photo("cat.jpg"));
  await sent(routes, 1);
  const start = Date.now();
  await failed;
  const waited = Date.now() - start;
  expect(waited).toBeGreaterThan(4500);
  expect(waited).toBeLessThan(6500);
  const late = await routes[0].fulfill(reply("cat")).then(
    () => "fulfilled",
    (error: Error) => error.message,
  );
  expect(late.length).toBeGreaterThan(0);
  await next(f, 2);
  await settle(page);
  await expectClear(f);
  await fillRest(f, "Milo");
  await f.radio("dog").check();
  await saveAndCheck(f, "Milo", "dog");
});
