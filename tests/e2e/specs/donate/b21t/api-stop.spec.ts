import { expect } from "@playwright/test";

import { downPort } from "../../b20t/down";
import { test } from "../../consoleErrors";
import { recordsOfKey } from "../db";
import { receiptRef, reviewKey } from "../steps";
import { startGate, type Gate } from "./gate";
import { enter } from "./keys";
import { locales, picture } from "./seen";
import { expectReviewError } from "./themes";
import { texts } from "./texts";

test.skip(!downPort, "Only for the API down run (B20_API_DOWN_PORT).");

// The API records the donation but its answer is lost, or the API stops before Confirm. The donor sees an error,
// and Confirm again with the keyboard gives one receipt and one record.
const ways = { "the answer is lost": 1, "the API stops": 0 };
for (const locale of locales) {
  for (const [how, recorded] of Object.entries(ways)) {
    test(`B-21 /${locale} ${how}: error, then Confirm again gives one receipt`, async ({ page }) => {
      const t = texts[locale];
      await page.setViewportSize({ width: 390, height: 900 });
      let gate: Gate = await startGate();
      try {
        await page.goto(`/${locale}/campaigns/milo-vaccines/donate/review?amount=20`);
        if (recorded) gate.state.drop = true;
        else await gate.stop();
        await enter(page, t.confirm, "button");
        await expectReviewError(page, t.unavailable, "unavailable");
        const key = await reviewKey(page);
        expect(recordsOfKey(key)).toHaveLength(recorded);
        await page.screenshot({ path: picture(`unavailable-${locale}-${recorded}`), fullPage: true });

        if (recorded) gate.state.drop = false;
        else gate = await startGate();
        await enter(page, t.confirm, "button");
        const reference = await receiptRef(page);
        expect(recordsOfKey(key).map((record) => record.reference)).toEqual([reference]);
      } finally {
        await gate.stop().catch(() => {});
      }
    });
  }
}
