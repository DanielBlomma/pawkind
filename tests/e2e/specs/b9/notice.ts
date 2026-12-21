import { expect, type Page } from "@playwright/test";

import { type Locale, text } from "./data";

// K3: the simulation notice on the amount step and the review page, in en and ms.
export async function expectNotice(page: Page, locale: Locale) {
  const notice = page.getByRole("main").getByRole("status").filter({ hasText: text[locale].noticeTitle });
  await expect(notice).toHaveCount(1);
  await expect(notice).toBeVisible();
  await expect(notice.getByText(text[locale].noticeTitle, { exact: true })).toBeVisible();
  await expect(notice.getByText(text[locale].simulated, { exact: true })).toBeVisible();
  await expect(notice.getByText(text[locale].noticeText, { exact: true })).toBeVisible();
}
