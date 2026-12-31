import { expect, mergeTests } from "@playwright/test";

import { downPort } from "../../b20t/down";
import { test as memberTest } from "../../b194/member";
import { test as apiTest } from "../api";
import { addSession, expectOneLimit } from "../limit";
import { expectRefused } from "../refused";
import { picture, timedVisit, views } from "../visit";
import { errorOf, healthy, paths, readOf, seeError } from "./visits";

// B-228: the proxy and the page read the API. The reads have one limit together.
const test = mergeTests(memberTest, apiTest);
test.skip(!downPort, "Only for the API down run (down.config.ts).");
test.setTimeout(90_000);

for (const { locale, viewport } of [views[0], views[3]]) {
  for (const { name, path } of paths) {
    test.describe(`${name} page of /${locale} at ${viewport.width}`, () => {
      test.beforeEach(async ({ page, member }) => {
        await page.setViewportSize(viewport);
        await healthy(page, readOf(name, member.campaign.id));
      });

      test("no answer: the error comes after one limit", async ({ page, member, startApi }) => {
        const { id } = member.campaign;
        await addSession(page);
        const api = await startApi(() => "silent");
        await expectOneLimit(page, `/${locale}${path(id)}`, errorOf(page, name, locale), api, [readOf(name, id)]);
        await picture(page, `page-silent-${name}`);
      });

      for (const fault of ["refused", "503"]) {
        test(`${fault}: the error comes at once`, async ({ page, member, startApi }) => {
          const { id } = member.campaign;
          const api = fault === "503" ? await startApi(() => "fail") : await expectRefused();
          const waited = await timedVisit(page, `/${locale}${path(id)}`, () => seeError(page, name, locale));
          expect(waited).toBeLessThan(3000);
          if (api) expect(api.log).toContain(`GET ${readOf(name, id)} 503`);
          await picture(page, `page-${fault}-${name}`);
        });
      }
    });
  }
}
