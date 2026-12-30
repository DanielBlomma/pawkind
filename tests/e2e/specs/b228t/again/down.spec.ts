import { expect } from "@playwright/test";

import { downPort } from "../../b20t/down";
import { test } from "../api";
import { dataPages, expectData } from "../pages/data";
import { errorOf, seeError } from "../pages/visits";
import { picture, views } from "../visit";

// B-228: after a fault in the check of the proxy, Try again of the page reads the API again and shows the data.
test.skip(!downPort, "Only for the API down run (down.config.ts).");

for (const { locale, viewport } of [views[0], views[3]]) {
  for (const one of dataPages) {
    test(`/${locale}/${one.path} at ${viewport.width}: Try again shows the page when the API works again`, async ({ page, startApi }) => {
      await page.setViewportSize(viewport);
      const api = await startApi(() => "fail");
      await page.goto(`/${locale}/${one.path}`, { waitUntil: "networkidle" });
      await seeError(page, one.name, locale);
      expect(api.log).toContain(`GET ${one.read} 503`);
      api.log.length = 0;
      api.rule = () => "ok";
      await errorOf(page, one.name, locale)[1].click();
      await expectData(page, one, locale, api.log);
      await picture(page, `again-${one.name}`);
    });

    test(`/${locale}/${one.path} at ${viewport.width}: the mark of the proxy from a browser does not count`, async ({ page, startApi }) => {
      await page.setViewportSize(viewport);
      const api = await startApi(() => "ok");
      await page.setExtraHTTPHeaders({ "x-pawkind-api-down": "1" });
      await page.goto(`/${locale}/${one.path}`);
      await expectData(page, one, locale, api.log);
    });
  }
}
