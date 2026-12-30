import { expect, mergeTests } from "@playwright/test";

import { downPort } from "../../b20t/down";
import { test as memberTest } from "../../b194/member";
import { test as apiTest } from "../api";
import { expectRefused } from "../refused";
import { picture, timedVisit, views } from "../visit";
import { visitSilentApi } from "../visits";
import { healthy, visitsOf } from "./visits";

// B-228: the pages that read the API in the proxy and in the page. The reads have one limit together.
const test = mergeTests(memberTest, apiTest);
test.skip(!downPort, "Only for the API down run (down.config.ts).");

for (const { locale, viewport } of views) {
  test(`/${locale} at ${viewport.width}, no answer: each page shows its error after one limit`, async ({ browser, page, member, startApi }) => {
    test.setTimeout(120_000);
    const { id } = member.campaign;
    await healthy(page, id);
    const api = await startApi(() => "silent");
    await visitSilentApi(browser, api, visitsOf(locale, viewport, id, "silent"), true);
  });

  for (const fault of ["refused", "503"]) {
    test(`/${locale} at ${viewport.width}, ${fault}: each page shows its error at once`, async ({ page, member, startApi }) => {
      const { id } = member.campaign;
      await healthy(page, id);
      await page.setViewportSize(viewport);
      const api = fault === "503" ? await startApi(() => "fail") : await expectRefused();
      for (const { path, name, reads, check } of visitsOf(locale, viewport, id, fault)) {
        if (api) api.log.length = 0;
        expect(await timedVisit(page, path, () => check(page)), path).toBeLessThan(3000);
        await picture(page, name);
        if (api) expect(api.log).toEqual(expect.arrayContaining(reads.map((read) => `GET ${read} 503`)));
      }
    });
  }
}
