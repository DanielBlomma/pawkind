import { expect, type Page } from "@playwright/test";

import { tabTo } from "./amount";
import { rm, text, type Locale } from "./helpers";

/** Tab to the target, press Enter and wait for the URL. */
export async function enterAt(page: Page, target: Parameters<typeof tabTo>[1], url: string) {
  await tabTo(page, target);
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(url);
}

/** With only the keyboard: Discover, the campaign of Milo, RM 20 on the amount step and Continue to the review page. */
export async function keyboardToReview(page: Page, locale: Locale) {
  const t = text[locale];
  await page.goto(`/${locale}`);
  await enterAt(page, page.getByRole("link", { name: t.milo }), `/${locale}/campaigns/milo-vaccines`);
  const donate = page.getByRole("main").getByRole("link", { name: locale === "en" ? "Donate to Milo" : "Derma kepada Milo" });
  await enterAt(page, donate, `/${locale}/campaigns/milo-vaccines/donate`);

  await tabTo(page, page.getByRole("radio", { name: rm("20"), exact: true }));
  await page.keyboard.press("Space");
  await expect(page.getByRole("radio", { name: rm("20"), exact: true })).toBeChecked();
  const review = `/${locale}/campaigns/milo-vaccines/donate/review?amount=20`;
  await enterAt(page, page.getByRole("button", { name: t.continue }), review);
}
