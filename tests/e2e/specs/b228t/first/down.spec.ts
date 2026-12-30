import { expect } from "@playwright/test";

import { downPort } from "../../b20t/down";
import { test } from "../api";
import { dataPages, expectData } from "../pages/data";
import { picture, timedVisit, views } from "../visit";

// B-228 criterion 1: the first visit after a pause goes to a campaign page or a shelter page.
test.skip(!downPort, "Only for the API down run (down.config.ts).");
/** Longer than the two old limits of 5 s, one of the proxy and one of the page. */
const startMs = 12_000;

for (const { locale, viewport } of [views[0], views[3]]) {
  for (const one of dataPages) {
    test(`/${locale}/${one.path} at ${viewport.width}: the first visit shows the page`, async ({ page, startApi }) => {
      await page.setViewportSize(viewport);
      const api = await startApi(() => "ok", startMs);
      const waited = await timedVisit(page, `/${locale}/${one.path}`, () => expectData(page, one, locale, api.log));
      await picture(page, `first-${one.name}`);
      expect(waited, "the visit waited for the start").toBeGreaterThanOrEqual(startMs);
    });
  }
}
