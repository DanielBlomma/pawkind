import { expect, type Page } from "@playwright/test";

import { card } from "./b14";
import { seeAllCards } from "./seeAll";
import { main, milo, texts, type Loc } from "./b14t";

/** The amount in a money text such as "RM 1,050.50". */
export const amountOf = (text: string) => Number(text.replace(/[^\d.]/g, ""));

/** The raised amount of Milo as each page shows it: the dashboard Raised, the campaign page and the Discover card (.card-amount). */
export async function raisedTexts(page: Page, locale: Loc) {
  await page.goto(`/${locale}/shelters/demo`);
  const dashboard = await card(page, milo.name[locale]).locator("tfoot td").innerText();
  await page.goto(`/${locale}/campaigns/${milo.id}`);
  const money = await main(page).locator(".campaign-money").innerText();
  const progress = await main(page).locator(".campaign-progress-text").innerText();
  await page.goto(`/${locale}`);
  await seeAllCards(page);
  const discover = await main(page).locator("li").filter({ hasText: milo.name[locale] }).locator(".card-amount").textContent();
  return { dashboard, money, progress, discover };
}

/** A simulated donation through the donation form, to the receipt. */
export async function donate(page: Page, locale: Loc, amount: string) {
  const t = texts[locale].Donate;
  await page.goto(`/${locale}/campaigns/${milo.id}/donate`);
  await main(page).getByRole("radio", { name: t.otherOption }).check();
  await main(page).getByRole("textbox", { name: t.otherLabel }).fill(amount);
  await main(page).getByRole("button", { name: t.continue }).click();
  await main(page).getByRole("button", { name: t.confirm }).click();
  await expect(main(page).getByRole("heading", { level: 1 })).toHaveText(t.receiptTitle);
}
