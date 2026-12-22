import { expect } from "@playwright/test";

import { locales } from "../../b19/login";
import { consoleErrors, test } from "../../consoleErrors";
import { recordedWeb, startRecorded, stopRecorded, writeRequests } from "../../b118/recorded";
import { expectDemo, widths } from "../demo";
import { decideAll } from "../k3steps";
import { browserWrites, storage } from "../tabs";
import { shot } from "../shots";

test.describe.configure({ mode: "serial" });
test.beforeAll(startRecorded);
test.afterAll(stopRecorded);

/** B-118 criterion 3: the decisions change only this tab; the API and the web server get no write request. */
for (const locale of locales) {
  const url = `${recordedWeb}/${locale}/moderation/demo`;
  for (const width of widths) {
    test(`k3 ${locale} ${width}: decisions stay in the tab and send no write`, async ({ page, context }) => {
      const writes = browserWrites(context);
      await page.setViewportSize({ width, height: 900 });
      const other = await context.newPage();
      const otherErrors = consoleErrors(other);
      await other.goto(url);
      await page.goto(url);
      await expectDemo(page, locale);
      const before = await storage(page);
      await decideAll(page, locale, true);
      await shot(page, "k3-done", locale);
      expect(await storage(page)).toEqual(before);
      await expectDemo(other, locale);
      await other.reload();
      await expectDemo(other, locale);
      await page.reload();
      await expectDemo(page, locale);
      expect(writeRequests()).toEqual([]);
      expect(writes).toEqual([]);
      expect(otherErrors()).toEqual([]);
    });
  }
}
