import { expect, type Page } from "@playwright/test";

import { logInDonor } from "../b119/account";
import { emptyAccount, texts } from "../b119/donor";
import { api } from "./claim";

export const names = {
  en: { milo: "Vaccines for Milo", bella: "Leg surgery for Bella", coco: "Fresh food for Coco" },
  ms: { milo: "Vaksin untuk Milo", bella: "Pembedahan kaki untuk Bella", coco: "Makanan segar untuk Coco" },
};

/** A new donor logs in, donates RM 21 to Milo, then RM 22 to Bella, and follows Coco with no donation. */
export async function donorWithAnimals(page: Page, locale: "en" | "ms") {
  await logInDonor(page, await emptyAccount(), locale);
  for (const [slug, amount] of [["milo-vaccines", 21], ["bella-leg-surgery", 22]] as const) {
    await page.goto(`/${locale}/campaigns/${slug}/donate/review?amount=${amount}`);
    await page.getByRole("button", { name: texts[locale].Donate.paid }).click();
    await expect(page).toHaveURL(/\/donate\/receipt\?ref=/);
  }
  expect((await page.request.put(`${api}/donor/follows/coco-food`)).status()).toBe(204);
}
