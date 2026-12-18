import { expect, type Locator, type Page } from "@playwright/test";

/** Presses Tab until the target has the focus. Only the keyboard moves the focus. */
export async function tabTo(page: Page, target: Locator) {
  for (let i = 0; i < 60; i++) {
    await page.keyboard.press("Tab");
    if (await target.evaluate((element) => element === document.activeElement).catch(() => false)) return;
  }
  throw new Error(`Tab did not reach ${target}`);
}

export const rm = (amount: string) => `RM ${amount}`;
export const row = (page: Page, term: string) =>
  page.locator(".donate-summary > div").filter({ has: page.getByRole("term").getByText(term, { exact: true }) }).getByRole("definition");

/** The raised amount on the campaign page, as a number. */
export async function raisedOnPage(page: Page) {
  const text = await page.locator(".campaign-money > div").nth(1).getByRole("definition").innerText();
  return Number(text.replace(/[^\d.]/g, ""));
}

/** On Discover, the donor finds Milo with the search and the animal filter, with only the keyboard. */
export async function findMilo(page: Page) {
  const count = page.getByRole("status").filter({ hasText: /campaigns? found/ });
  await expect(count).toHaveText("8 campaigns found");
  await tabTo(page, page.getByRole("searchbox", { name: "Search campaigns" }));
  await page.keyboard.type("paws haven");
  await expect(count).toHaveText("3 campaigns found");
  const animal = page.getByRole("combobox", { name: "Animal", exact: true });
  await tabTo(page, animal);
  await page.keyboard.type("Cat");
  await expect(animal).toHaveValue("cat");
  await expect(count).toHaveText("1 campaign found");
  const card = page.locator(".browse-list > li");
  await expect(card).toHaveCount(1);
  await expect(card).toContainText("Vaccines for Milo");
  await expect(card).toContainText("Demo");
  return card;
}
