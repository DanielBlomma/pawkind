import { expect, type Page } from "@playwright/test";

/** The impact view shows the label "Illustrative" and the simulated amount of each selected campaign. */
export async function impact(page: Page, picks: string[][]) {
  const main = page.getByRole("main");
  await expect(page).toHaveURL("/en/sponsors/dashboard");
  await expect(main).toContainText("Illustrative – not verified impact");
  const cards = main.locator("li");
  await expect(cards.getByRole("heading", { level: 2 })).toHaveText(picks.map(([name]) => name));
  for (const [name] of picks) await expect(cards.filter({ hasText: name }).locator("dd").first()).toHaveText("RM 250");
}
