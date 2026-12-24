import { expect, test, type Route } from "@playwright/test";

import { consoleErrors } from "../consoleErrors";
import { expectClear, fillRest } from "./checks";
import { form, next, open, photo } from "./form";
import { hold, sent, settle } from "./hold";
import { saveAndCheck } from "./save";

/** B-144 criterion 3: an API error gives no type and no error message, and the form works as before. */
const failures: [string, (route: Route) => Promise<void>][] = [
  ["status 500", (route) => route.fulfill({ status: 500, json: { detail: "Internal Server Error" } })],
  ["status 429", (route) => route.fulfill({ status: 429, json: { detail: "Too many requests" } })],
  ["no connection", (route) => route.abort("failed")],
  ["a wrong answer", (route) => route.fulfill({ json: { suggestion: { species: "horse", confidence: 0.99 } } })],
];
// Only the native message of the failed suggestion request is allowed.
const known = (text: string) => /species\/suggestion/.test(text) && /status of (500|429)|net::ERR_FAILED/.test(text);

for (const [name, fail] of failures) {
  test(`K3 en: ${name} gives no type, and the shelter selects one and saves`, async ({ page }) => {
    const errors = consoleErrors(page);
    const f = form(page, "en");
    const routes = await hold(page);
    await open(f);
    await f.photoInput.setInputFiles(photo("cat.jpg"));
    await sent(routes, 1);
    await fail(routes[0]);
    await next(f, 2);
    await settle(page);
    await expectClear(f);
    await expect(f.main.getByRole("alert")).toHaveCount(0);
    await fillRest(f, "Pip");
    await f.radio("dog").check();
    await saveAndCheck(f, "Pip", "dog");
    expect(errors().filter((text) => !known(text))).toEqual([]);
  });
}
