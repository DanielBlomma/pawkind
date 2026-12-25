import { expect } from "@playwright/test";

import { locales } from "../b12t";
import { test } from "../consoleErrors";
import { expectClear, expectSuggested } from "./checks";
import { form, next, open, photo } from "./form";
import { hold, reply, sent, settle } from "./hold";

/** B-144 edge case, a second photo after a change of the type, and a second photo with no change. */
test("Edge en: after the shelter changes the type, a new photo sends no request and the type stays", async ({ page }) => {
  const f = form(page, "en");
  const routes = await hold(page);
  await open(f);
  await f.photoInput.setInputFiles(photo("cat.jpg"));
  await sent(routes, 1);
  await routes[0].fulfill(reply("cat"));
  await next(f, 2);
  await expectSuggested(f, "cat");
  await f.radio("dog").click();
  await f.main.getByRole("button", { name: f.t.back }).click();
  await f.photoInput.setInputFiles(photo("car.jpg"));
  await page.waitForTimeout(1000);
  expect(routes).toHaveLength(1);
  await next(f, 2);
  await expect(f.radio("dog")).toBeChecked();
  await expect(f.hint).toHaveCount(0);
});

for (const locale of locales) {
  test(`Edge ${locale}: with no change, a new photo replaces the suggestion, and a photo with no suggestion clears it`, async ({ page }) => {
    const f = form(page, locale);
    const routes = await hold(page);
    await open(f);
    const back = f.main.getByRole("button", { name: f.t.back });
    for (const [index, [file, kind]] of (
      [
        ["cat.jpg", "cat"],
        ["dog.jpg", "dog"],
        ["apple.jpg", null],
      ] as const
    ).entries()) {
      if (index > 0) await back.click();
      await f.photoInput.setInputFiles(photo(file));
      await sent(routes, index + 1);
      await routes[index].fulfill(reply(kind));
      await settle(page);
      await next(f, 2);
      await (kind ? expectSuggested(f, kind) : expectClear(f));
    }
  });
}
