import { expect, type Page, type Response } from "@playwright/test";

import { texts, uuid } from "./texts";

const isConfirm = (response: Response) => response.request().method() === "POST" && response.url().includes("/sponsors/review");

/** Confirm, then the error shows after the answer of the server action, and the review URL has the key. */
export async function confirmFails(page: Page, locale: keyof typeof texts) {
  const answer = page.waitForResponse(isConfirm);
  await page.getByRole("button", { name: texts[locale].confirm }).click();
  await answer;
  await expect(page.getByRole("main").getByRole("alert")).toHaveText(texts[locale].apiUnavailable);
  await expect(page).toHaveURL(new RegExp(`/sponsors/review\\?.*&key=${uuid}$`));
  return new URL(page.url()).searchParams.get("key")!;
}
