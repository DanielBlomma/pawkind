import { expect, type Page } from "@playwright/test";

import { texts, type Loc } from "../b19/login";
import { typeAmount } from "./pay";
import { heading, pushDonate } from "./steps";

/** From the campaign page, the donor pushes Donate and types RM 25.50. The review opens. */
export async function openReview(page: Page, locale: Loc, id: string, animal: string) {
  await page.goto(`/${locale}/campaigns/${id}`);
  await pushDonate(page, locale, animal);
  await typeAmount(page, locale, "25.50");
  await expect(heading(page)).toHaveText(texts[locale].Donate.reviewTitle);
}
