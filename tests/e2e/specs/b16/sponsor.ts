import { expect, type Page } from "@playwright/test";

import type { Input } from "./input";
import { row } from "./row";

/** The two medical care campaigns that the sponsor selects, with their shelters. */
const picks = [
  ["Vaccines for Milo", "Paws Haven KL"],
  ["Leg surgery for Bella", "Selangor Stray Care"],
];

/** TS-3: without login, give RM 500 to two medical care campaigns, then open the impact view. */
export async function sponsor(page: Page, use: Input) {
  const main = page.getByRole("main");
  await page.goto("/en");
  await use.press(page.getByRole("navigation").getByRole("link", { name: "For sponsors" }));
  // The home page has the same filter, so wait for the sponsor page before the next key.
  await expect(page).toHaveURL("/en/sponsors");
  await use.choose(main.getByRole("combobox", { name: "Type of help" }), "Medical care");
  await expect(main.getByRole("checkbox")).toHaveCount(3);
  for (const [name] of picks) await use.press(main.getByRole("checkbox", { name }));
  await use.write(main.getByRole("textbox", { name: "Amount in RM" }), "500");
  await use.press(main.getByRole("button", { name: "Continue to check" }));

  await expect(page).toHaveURL(/\/en\/sponsors\/review\?/);
  for (const [name, shelter] of picks) await expect(row(page, `${name} – ${shelter}`)).toHaveText("RM 250");
  await use.press(main.getByRole("button", { name: "Confirm simulated sponsorship" }));

  await expect(page).toHaveURL(/\/en\/sponsors\/confirmation\?ref=SIM-/);
  await expect(row(page, "Payment")).toHaveText("Simulated");
  await expect(row(page, "Total")).toHaveText("RM 500");
  await use.press(main.getByRole("link", { name: "Open your sponsor dashboard" }));

  await expect(page).toHaveURL("/en/sponsors/dashboard");
  await expect(main).toContainText("Illustrative – not verified impact");
  const cards = main.locator("li");
  await expect(cards.getByRole("heading", { level: 2 })).toHaveText(picks.map(([name]) => name));
  for (const [name] of picks) {
    await expect(cards.filter({ hasText: name }).getByRole("definition").first()).toHaveText("RM 250");
  }
}
