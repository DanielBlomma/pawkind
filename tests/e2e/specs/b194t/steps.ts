import { expect, type Page } from "@playwright/test";

import type { Loc } from "../b19/login";
import { expectSeen } from "../b158t/seen";

export type Shown = { id: string; title: string; animal: string; shelter: string };
export const main = (page: Page) => page.getByRole("main");
export const heading = (page: Page) => page.getByRole("heading", { level: 1 });
export const donateTo = (locale: Loc, animal: string) => ({ en: `Donate to ${animal}`, ms: `Derma kepada ${animal}` })[locale];

/** The donor pushes the Donate button of the campaign page. */
export const pushDonate = (page: Page, locale: Loc, animal: string) =>
  main(page).getByRole("link", { name: donateTo(locale, animal), exact: true }).click();

/** The donate page of this campaign: its address, the heading, and its title and shelter that a user sees. */
export async function expectDonatePage(page: Page, locale: Loc, { id, title, animal, shelter }: Shown) {
  await expect(page).toHaveURL(new RegExp(`/${locale}/campaigns/${id}/donate(\\?amount=[\\d.]+)?$`));
  await expect(heading(page)).toHaveText(donateTo(locale, animal));
  await expect(page).toHaveTitle(new RegExp(`^${donateTo(locale, animal)} – `));
  const recipient = main(page).getByText(`${title}, ${{ en: "by", ms: "oleh" }[locale]} ${shelter}`, { exact: true });
  await expect(recipient).toHaveCount(1);
  await expectSeen(recipient);
}

/** The donor pushes Donate, and the donate page of this campaign opens. A reload gives the same page with HTTP 200. */
export async function openDonate(page: Page, locale: Loc, shown: Shown) {
  await pushDonate(page, locale, shown.animal);
  await expectDonatePage(page, locale, shown);
  expect((await page.reload())?.status()).toBe(200);
  await expectDonatePage(page, locale, shown);
}
