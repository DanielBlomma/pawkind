import { expect } from "@playwright/test";

import { locales } from "../../b19/login";
import { expectSelected, main } from "../list";
import { expectConfirmation, expectReview, type Parts } from "../parts";
import { expectRecord, recordCount } from "../records";
import { confirm } from "../steps";
import { test } from "../test";

// B-195: a review URL with a campaign that is not public. The review does not show it, and the API does not record it.
const key = "7d0f3c52-1b7e-4a39-9c0e-52f1f4a6b195";
for (const locale of locales) {
  for (const status of ["unknown", "draft", "in review", "rejected"] as const) {
    test(`/${locale}: a review URL with a campaign that is ${status}`, async ({ page, member, keys }) => {
      const bad = status === "unknown" ? "no-such-campaign" : member.notPublic[status];
      const { id, title } = locale === "ms" ? member.translated : member.campaign;
      const review = `/${locale}/sponsors/review?amount=500&campaigns=`;
      for (const choice of [bad, `${bad}&key=${key}`, `${bad},${id}&key=${key}`]) {
        await page.goto(review + choice);
        await expect(page).toHaveURL(`/${locale}/sponsors`);
        await expect(main(page).getByRole("checkbox").first()).toBeEnabled();
        await expectSelected(page, locale, []);
        await expect(main(page)).not.toContainText(bad);
      }
      const parts: Parts = [[[`${title} – ${member.shelter}`, "RM 500"]], "RM 500", [id, bad]];
      await page.goto(`${review}${bad},${id}`);
      await expectReview(page, locale, ...parts);
      expect(recordCount(id)).toBe(0);
      keys.clear();
      await confirm(page, locale);
      const reference = await expectConfirmation(page, locale, ...parts);
      expectRecord(reference, keys, 500, [id]);
      if (status !== "unknown") expect(recordCount(bad)).toBe(0);
    });
  }
}
