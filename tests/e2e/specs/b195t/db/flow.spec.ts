import { expect } from "@playwright/test";

import { cases, picture } from "../../b194t/proof";
import { expectNoScroll } from "../../donate/b21t/seen";
import { box, choose, expectSelected } from "../list";
import { expectConfirmation, expectReview, type Parts } from "../parts";
import { cardPicture } from "../picture";
import { expectRecord, recordCount } from "../records";
import { confirm, toReview } from "../steps";
import { test } from "../test";

// B-195 criteria 1 to 3: a sponsor gives RM 250 to one approved campaign of a member.
for (const { viewport, locale } of cases) {
  test.describe(`/${locale} at ${viewport.width}`, () => {
    test.use({ viewport });
    test("a sponsor selects, reviews and confirms a member campaign", async ({ page, member, keys }) => {
      const { id, title } = locale === "ms" ? member.translated : member.campaign;
      const parts: Parts = [[[`${title} – ${member.shelter}`, "RM 250"]], "RM 250", [id]];
      await choose(page, locale, [title], "250");
      await expectSelected(page, locale, [title]);
      await expectNoScroll(page, viewport.width);
      await cardPicture(page, "k1", locale, box(page, title));

      await toReview(page, locale);
      await expectReview(page, locale, ...parts);
      await page.reload();
      await expectReview(page, locale, ...parts);
      await expectNoScroll(page, viewport.width);
      await picture(page, "k2", locale);
      expect(recordCount(id)).toBe(0);

      await confirm(page, locale);
      const reference = await expectConfirmation(page, locale, ...parts);
      expectRecord(reference, keys, 250, [id]);
      await page.reload();
      expect(await expectConfirmation(page, locale, ...parts)).toBe(reference);
      expectRecord(reference, keys, 250, [id]);
      expect(recordCount(id)).toBe(1);
      await expectNoScroll(page, viewport.width);
      await picture(page, "k3", locale);
    });
  });
}
