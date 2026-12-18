import { expect, type Page } from "@playwright/test";

import { notice, tabTo } from "./steps";

/** At 320 CSS px, with only the keyboard: open For sponsors, filter by Medical care, select Bella and enter RM 500. */
export async function chooseBellaWithKeys(page: Page) {
  await page.setViewportSize({ width: 320, height: 640 });
  await page.goto("/en");
  await tabTo(page, page.getByRole("navigation").getByRole("link", { name: "For sponsors" }));
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL("/en/sponsors");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Sponsor animal campaigns");
  await expect(notice(page)).toContainText("Simulated");

  const count = page.getByRole("status").filter({ hasText: /campaigns? found/ });
  await expect(count).toHaveText("7 campaigns found");
  const filter = page.getByRole("combobox", { name: "Type of help" });
  await tabTo(page, filter);
  await page.keyboard.type("Medical");
  await expect(filter).toHaveValue("medical");
  await expect(count).toHaveText("3 campaigns found");
  const cards = page.locator(".sponsor-list > li");
  await expect(cards).toHaveCount(3);
  for (const card of await cards.all()) await expect(card).toContainText("Why it shows: Medical care");

  const bella = page.getByRole("checkbox", { name: "Leg surgery for Bella" });
  await tabTo(page, bella);
  await page.keyboard.press("Space");
  await expect(bella).toBeChecked();
  await expect(page.getByText("1 campaign selected")).toBeVisible();
  await tabTo(page, page.getByRole("textbox", { name: "Amount in RM" }));
  await page.keyboard.type("500");
  await page.keyboard.press("Enter");

  await expect(page).toHaveURL("/en/sponsors/review?campaigns=bella-leg-surgery&amount=500");
}
