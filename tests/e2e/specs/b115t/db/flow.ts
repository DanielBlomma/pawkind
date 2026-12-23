import { expect, type Page } from "@playwright/test";

import en from "../../../../../apps/web/messages/en.json" with { type: "json" };
import ms from "../../../../../apps/web/messages/ms.json" with { type: "json" };

export const messages = { en, ms };
export type Locale = keyof typeof messages;
export const campaigns = ["milo-vaccines", "bella-leg-surgery"];
export const widths = [["en", 1280], ["en", 390], ["ms", 1280], ["ms", 390]] as [Locale, number][];

/** A picture of an error state, outside the proof folder of the criteria. */
export const extra = (name: string) => new URL(`../../../../../.orkestern/b115t/extra/${name}.png`, import.meta.url).pathname;

/** As a user: on /sponsors, select two campaigns, type the amount, go to the review and push Confirm. */
export async function sponsor(page: Page, locale: Locale, amount: number) {
  const t = messages[locale];
  await page.goto(`/${locale}/sponsors`);
  const list = page.locator(".sponsor-list");
  for (const id of campaigns) await list.getByRole("checkbox").and(page.locator(`[value="${id}"]`)).check();
  await page.getByRole("textbox", { name: t.Sponsors.amountLabel }).fill(String(amount));
  await page.getByRole("button", { name: t.Donate.continue }).click();
  await expect(page).toHaveURL(new RegExp(`/${locale}/sponsors/review\\?`));
  const answer = page.waitForResponse((r) => r.request().method() === "POST" && r.url().includes("/sponsors/review"));
  await page.getByRole("button", { name: t.Sponsors.confirm }).click();
  await answer;
}
