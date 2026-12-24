import { expect } from "@playwright/test";

import { fill } from "../b12-new-helpers";
import { test } from "../consoleErrors";
import { expectSuggested } from "./checks";
import { form, next, open, photo } from "./form";
import { hold, reply, sent, settle } from "./hold";

/** B-144 edge case, two photos: only the answer of the last photo counts, also when it comes first. */
test("Edge en: the answer of the first photo after the answer of the second photo does not count", async ({ page }) => {
  const f = form(page, "en");
  const routes = await hold(page);
  await open(f);
  await f.photoInput.setInputFiles(photo("cat.jpg"));
  await sent(routes, 1);
  await f.photoInput.setInputFiles(photo("dog.jpg"));
  await sent(routes, 2);
  await routes[1].fulfill(reply("dog"));
  await expect(f.live).toHaveText(fill(f.t.speciesSuggestedAnnounce, { species: f.t.species.dog }));
  await routes[0].fulfill(reply("cat"));
  await settle(page);
  await next(f, 2);
  await expectSuggested(f, "dog");
});
