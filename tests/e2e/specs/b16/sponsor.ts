import { expect, type Page } from "@playwright/test";

import type { Input } from "./input";
import { impact } from "./impact";
import { row } from "./row";

/** The two campaigns and their shelters. */
const picks = [
  ["Vaccines for Milo", "Paws Haven KL"],
  ["Leg surgery for Bella", "Selangor Stray Care"],
];

/** TS-3: without login, give RM 500 to two medical care campaigns, then open the impact view. */
export async function sponsor(page: Page, use: Input) {
  const main = page.getByRole("main");
  await page.goto("/en");
  await use.press(page.getByRole("navigation").getByRole("link", { name: "For sponsors" }));
  // Wait, because the home page has the same filter.
  await expect(page).toHaveURL("/en/sponsors");
  await use.choose(main.getByRole("combobox", { name: "Type of help" }), "Medical care");
  await expect(main.getByRole("checkbox")).toHaveCount(3);
  for (const [name] of picks) await use.press(main.getByRole("checkbox", { name }));
  await use.write(main.getByRole("textbox", { name: "Amount in RM" }), "500");
  await use.press(main.getByRole("button", { name: "Continue to check" }));

  await expect(page).toHaveURL(/\/en\/sponsors\/review\?/);
  for (const [name, shelter] of picks) await expect(row(page, `${name} – ${shelter}`)).toHaveText("RM 250");
  await use.press(main.getByRole("button", { name: "Confirm simulated sponsorship" }));

  await expect(page).toHaveURL(/\/en\/sponsors\/confirmation\?ref=[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/);
  await expect(row(page, "Payment")).toHaveText("Simulated");
  await expect(row(page, "Total")).toHaveText("RM 500");
  await use.press(main.getByRole("link", { name: "Open your sponsor dashboard" }));

  await impact(page, picks);
}
