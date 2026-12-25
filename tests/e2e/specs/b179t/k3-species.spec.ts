import { expect, test, type Route } from "@playwright/test";

import { tablePhoto } from "../b122t/see";
import { hold, sent } from "../b144t/hold";
import { consoleErrors } from "../consoleErrors";
import { expectReady, startClock } from "./clock";
import { expectPhotoAndTips, openForm, toStep3 } from "./parts";

// K3: the tips and Continue do not wait for the type suggestion (B-144), and its failure does not remove the tips.
const answers: [string, (route: Route) => Promise<void> | undefined][] = [
  ["is open", () => undefined],
  ["gives status 500", (route) => route.fulfill({ status: 500, json: { detail: "Internal Server Error" } })],
  ["has no connection", (route) => route.abort("failed")],
];
// Only the native message of the failed suggestion request is allowed.
const known = (text: string) => /species\/suggestion/.test(text) && /status of 500|net::ERR_FAILED/.test(text);

for (const [name, answer] of answers) {
  test(`en: K3 the tips show and the shelter goes to step 3 when the type request ${name}`, async ({ page }) => {
    const errors = consoleErrors(page);
    const routes = await hold(page);
    const parts = await openForm(page, "en");
    const { s } = parts;
    await startClock(page, parts);
    await s.input.setInputFiles(tablePhoto("p5-cage.jpg"));
    await sent(routes, 1);
    await expectReady(page, "tips");
    await answer(routes[0]);
    await expectPhotoAndTips(parts, "p5-cage.jpg");
    await toStep3(parts);
    expect(errors().filter((text) => !known(text))).toEqual([]);
  });
}
