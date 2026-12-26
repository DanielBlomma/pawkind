import { expect, type Page } from "@playwright/test";

import type { Loc } from "../b19/login";
import { expectSeen } from "../b158t/seen";
import { heading, main } from "./steps";

/** The Sponsor link of the receipt opens the sponsor page of this animal at once, and again after a reload. */
export async function openSponsor(page: Page, locale: Loc, id: string, animal: string) {
  const title = { en: `Sponsor ${animal}`, ms: `Taja ${animal}` }[locale];
  await main(page).getByRole("link", { name: { en: "Sponsor", ms: "Taja" }[locale], exact: true }).click();
  await expect(page).toHaveURL(`/${locale}/campaigns/${id}/sponsor`);
  await expect(heading(page)).toHaveText(title);
  await expectSeen(heading(page));
  expect((await page.reload())?.status()).toBe(200);
  await expect(heading(page)).toHaveText(title);
}
