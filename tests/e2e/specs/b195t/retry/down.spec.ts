import { expect } from "@playwright/test";

import { locales, texts } from "../../b19/login";
import { downPort } from "../../b20t/down";
import { startGate } from "../../donate/b21t/gate";
import { expectStopped, tryAgain } from "../downSteps";
import { choose } from "../list";
import { expectConfirmation, expectReview, type Parts } from "../parts";
import { expectRecord, recordCount } from "../records";
import { confirm, toReview } from "../steps";
import { test } from "../test";

// B-195: the API stops before the review, Confirm and a reload.
test.skip(!downPort, "Only for the API down run.");
const demo = { en: "Vaccines for Milo", ms: "Vaksin untuk Milo" };
for (const locale of locales) {
  test(`/${locale}: the API stops in the middle of the flow`, async ({ page, member, keys }) => {
    const t = texts[locale].Sponsors;
    const { id, title } = locale === "ms" ? member.translated : member.campaign;
    const parts = (name: string): Parts => [[[`${demo[locale]} – Paws Haven KL`, "RM 250"], [name, "RM 250"]], "RM 500", [id, "milo-vaccines"]];
    const all = parts(`${title} – ${member.shelter}`);
    let [gate, reference] = [await startGate(), ""];
    try {
      await choose(page, locale, [title, demo[locale]], "500");
      await gate.stop();
      await toReview(page, locale);
      gate = await tryAgain(page, locale);
      await expectReview(page, locale, ...all);

      await gate.stop();
      await confirm(page, locale);
      await expectStopped(page, t.apiUnavailable);
      expect(recordCount(id)).toBe(0);
      await page.reload();
      gate = await tryAgain(page, locale);
      await expectReview(page, locale, ...all);
      await confirm(page, locale);
      reference = await expectConfirmation(page, locale, ...all);
      expectRecord(reference, keys, 500, ["milo-vaccines", id]);
    } finally {
      await gate.stop().catch(() => {});
    }
    await page.reload();
    expect(await expectConfirmation(page, locale, ...parts(t.nameMissing))).toBe(reference);
  });
}
