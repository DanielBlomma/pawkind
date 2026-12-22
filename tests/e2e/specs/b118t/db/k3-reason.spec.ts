import { expect } from "@playwright/test";

import { decision } from "../../b26/moderator";
import { locales, texts } from "../../b19/login";
import { test } from "../../consoleErrors";
import { recordedWeb, startRecorded, stopRecorded, writeRequests } from "../../b118/recorded";
import { expectDemo, names } from "../demo";
import { browserWrites } from "../tabs";
import { shot } from "../shots";

test.describe.configure({ mode: "serial" });
test.beforeAll(startRecorded);
test.afterAll(stopRecorded);

/** B-118 criterion 3, error cases: Reject with an empty reason or only spaces changes nothing and sends nothing. */
for (const locale of locales) {
  for (const reason of ["", "   "]) {
    test(`k3 ${locale}: Reject with the reason "${reason}" gives an alert`, async ({ page, context }) => {
      const writes = browserWrites(context);
      await page.goto(`${recordedWeb}/${locale}/moderation/demo`);
      await expectDemo(page, locale);
      const review = decision(page, texts[locale].ModerationDemo.review.name, locale);
      await review.reason.fill(reason);
      await review.reject.click();
      await expect(review.item.getByRole("alert")).toHaveText(texts[locale].Moderation.reasonEmpty);
      await expect(review.reason).toBeFocused();
      await expect(page.locator("main li.moderation-item h3")).toHaveText(names(locale));
      await expect(page.getByRole("main").getByRole("status")).toHaveText("");
      if (reason) await shot(page, "k3-reason", locale);
      expect(writeRequests()).toEqual([]);
      expect(writes).toEqual([]);
    });
  }
}
