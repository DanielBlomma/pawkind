import { expect } from "@playwright/test";

import { locales } from "../../b19/login";
import { amountField, choose, expectSelected } from "../list";
import { expectConfirmation, expectReview, type Parts } from "../parts";
import { expectRecord, recordCount } from "../records";
import { confirm, toReview, waysBack } from "../steps";
import { test } from "../test";

// B-195: RM 100.01 for one demo campaign and two member campaigns. The first two parts get 1 sen more.
const milo = { en: "Vaccines for Milo", ms: "Vaksin untuk Milo" };
for (const locale of locales) {
  test(`/${locale}: the parts of three campaigns, and Change, Back and the browser Back button`, async ({ page, member, keys }) => {
    const [a, b] = [member.campaign, member.translated];
    const second = locale === "ms" ? b.title : `Help ${b.animal.name}: Eye surgery`;
    const names = [a.title, milo[locale], second];
    const rows: Parts[0] = [[`${milo[locale]} – Paws Haven KL`, "RM 33.34"], [`${a.title} – ${member.shelter}`, "RM 33.34"], [`${second} – ${member.shelter}`, "RM 33.33"]];
    const parts: Parts = [rows, "RM 100.01", [a.id, b.id, "milo-vaccines"]];
    await choose(page, locale, names, "100.01");
    await toReview(page, locale);
    await expectReview(page, locale, ...parts);

    for (const back of waysBack(page, locale)) {
      await back();
      await expectSelected(page, locale, names);
      await expect(amountField(page, locale)).toHaveValue("100.01");
      await toReview(page, locale);
      await expectReview(page, locale, ...parts);
    }
    await confirm(page, locale);
    const reference = await expectConfirmation(page, locale, ...parts);
    expectRecord(reference, keys, 100.01, ["milo-vaccines", a.id, b.id]);
    expect([recordCount(a.id), recordCount(b.id)]).toEqual([1, 1]);
  });
}
