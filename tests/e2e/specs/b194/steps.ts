import { expect, type Page } from "@playwright/test";

import { formatMoney } from "../../../../apps/web/lib/money";
import { texts, type Loc } from "../b19/login";
import { expectSeen } from "../b158t/seen";
import { row } from "../donate/journey/steps";

export type Shown = { id: string; title: string; animal: string; shelter: string };
const main = (page: Page) => page.getByRole("main");

/** The Donate button of the campaign page opens the donate page, with the title of the campaign and the shelter. */
export async function openDonate(page: Page, locale: Loc, { id, title, animal, shelter }: Shown) {
  const t = texts[locale];
  await main(page).getByRole("link", { name: t.Campaign.donate.replace("{animal}", animal) }).click();
  await expect(page).toHaveURL(`/${locale}/campaigns/${id}/donate`);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(t.Donate.title.replace("{animal}", animal));
  await expectSeen(main(page).getByText(`${title}, ${{ en: "by", ms: "oleh" }[locale]} ${shelter}`, { exact: true }));
}

/** From the donate page: RM 20, then the review of this campaign. */
export async function openReview(page: Page, locale: Loc, shown: Shown) {
  const t = texts[locale].Donate;
  await main(page).getByRole("radio", { name: formatMoney(20, locale) }).check();
  await main(page).getByRole("button", { name: t.continue }).click();
  await expect(page).toHaveURL(`/${locale}/campaigns/${shown.id}/donate/review?amount=20`);
  await expectNames(page, locale, shown);
}

/** The rows of the review or the receipt have the title of the campaign and the shelter. */
export async function expectNames(page: Page, locale: Loc, { title, shelter }: Shown) {
  await expect(row(page, texts[locale].Donate.reviewCampaign)).toHaveText(title);
  await expect(row(page, texts[locale].Donate.reviewShelter)).toHaveText(shelter);
}
