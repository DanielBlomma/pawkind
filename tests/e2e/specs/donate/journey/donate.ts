import { expect, type Page } from "@playwright/test";

import { rm, row, tabTo } from "./steps";

/** On the campaign page of Milo, the donor types RM 1,250 with a comma, checks it and confirms, with only the keyboard. */
export async function donate1250(page: Page) {
  await tabTo(page, page.getByRole("main").getByRole("link", { name: "Donate to Milo" }));
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL("/en/campaigns/milo-vaccines/donate");
  await tabTo(page, page.getByRole("radio").first());
  await page.keyboard.press("Space");
  while (!(await page.getByRole("radio", { name: "Another amount" }).isChecked())) await page.keyboard.press("ArrowDown");
  await page.keyboard.press("Tab");
  await page.keyboard.type("1,250");
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL("/en/campaigns/milo-vaccines/donate/review?amount=1250");
  // The Amount row of the review page also has the "Change the amount" link in a second definition.
  await expect(row(page, "Amount").first()).toHaveText(rm("1,250"));
  await expect(row(page, "Campaign")).toHaveText("Vaccines for Milo");
  await expect(row(page, "Shelter")).toHaveText("Paws Haven KL");
  await tabTo(page, page.getByRole("button", { name: "Confirm simulated donation" }));
  await page.keyboard.press("Enter");
}
