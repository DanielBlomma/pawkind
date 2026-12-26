import { expect } from "@playwright/test";

import { texts } from "../../b19/login";
import { pictures } from "../../b22t/picture";
import { recordsOfAmount } from "../../b31/db";
import { uuid } from "../../b31/texts";
import { choose, toReview } from "../choice";
import { test } from "../sponsor";
import { expectParts, milo } from "../steps";

// B-195: one amount for a member campaign and a demo campaign, from the list to the confirmation.
for (const locale of ["en", "ms"] as const) {
  test(`/${locale}: a member and a demo campaign, the review, the record and a reload`, async ({ page, member, amount }) => {
    const { id, title } = locale === "ms" ? member.translated : member.campaign;
    const t = texts[locale].Sponsors;
    const main = page.getByRole("main");
    const chosen = [title, milo[locale]];
    const names = [`${title} – ${member.shelter}`, `${milo[locale]} – Paws Haven KL`];
    const parts = (heading: string) => expectParts(page, locale, heading, names, amount, id);
    await page.goto(`/${locale}/sponsors`);
    await choose(page, locale, chosen, String(amount));
    if (locale === "en") await pictures(page, "k1");
    await toReview(page, locale);
    await parts(t.reviewTitle);
    if (locale === "en") await pictures(page, "k2");

    await main.getByRole("button", { name: t.confirm }).click();
    await expect(page).toHaveURL(new RegExp(`/${locale}/sponsors/confirmation\\?ref=${uuid}$`));
    await parts(t.confirmationTitle);
    const reference = new URL(page.url()).searchParams.get("ref");
    expect(recordsOfAmount(amount)).toEqual([{ reference, amount, campaignIds: ["milo-vaccines", id] }]);
    await page.reload();
    await parts(t.confirmationTitle);
    if (locale === "en") await pictures(page, "k3");
  });
}
