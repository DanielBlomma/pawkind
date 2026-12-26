import { expect } from "@playwright/test";

import { cases, picture } from "../../b194t/proof";
import { expectNoScroll } from "../../donate/b21t/seen";
import { choose } from "../list";
import { expectConfirmation, expectReview, type Parts } from "../parts";
import { expectRecord } from "../records";
import { confirm, toReview } from "../steps";
import { test } from "../test";

// B-195 criterion 4: the flow of two demo campaigns, as before the change. The first part gets 1 sen more.
const names = {
  en: ["A safe place for Lucky", "Vaccines for Milo"],
  ms: ["Tempat selamat untuk Lucky", "Vaksin untuk Milo"],
};
for (const { viewport, locale } of cases) {
  test.describe(`/${locale} at ${viewport.width}`, () => {
    test.use({ viewport });
    test("a sponsor selects, reviews and confirms two demo campaigns", async ({ page, keys }) => {
      const [lucky, milo] = names[locale];
      const rows: Parts[0] = [[`${milo} – Paws Haven KL`, "RM 250.01"], [`${lucky} – Johor Furry Friends`, "RM 250"]];
      const parts: Parts = [rows, "RM 500.01", ["milo-vaccines", "lucky-rescue"]];
      await choose(page, locale, [lucky, milo], "500.01");
      await toReview(page, locale);
      await expectReview(page, locale, ...parts);
      await page.reload();
      await expectReview(page, locale, ...parts);
      expect(keys.size).toBe(0);
      await confirm(page, locale);
      const reference = await expectConfirmation(page, locale, ...parts);
      expectRecord(reference, keys, 500.01, ["milo-vaccines", "lucky-rescue"]);
      await page.reload();
      expect(await expectConfirmation(page, locale, ...parts)).toBe(reference);
      expectRecord(reference, keys, 500.01, ["milo-vaccines", "lucky-rescue"]);
      await expectNoScroll(page, viewport.width);
      await picture(page, "k4", locale);
    });
  });
}
