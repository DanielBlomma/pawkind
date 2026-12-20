import { expect, type Page } from "@playwright/test";

import { receiptRef } from "../donate/steps";
import type { Input } from "./input";
import { row } from "./row";

/** TS-1: from the home page, find an animal with a medical need, give RM 20 and get a simulated receipt. */
export async function donor(page: Page, use: Input) {
  const main = page.getByRole("main");
  await page.goto("/en");
  const chip = main.getByRole("button", { name: "Medical care" });
  await expect(chip).toBeEnabled(); // Disabled until hydration (#2413).
  await use.press(chip);
  await expect(main.getByRole("status").filter({ hasText: /found/ })).toHaveText("3 campaigns found for Medical care");
  await use.press(main.getByRole("link", { name: "Eye treatment for Rimau" }));
  await expect(page).toHaveURL("/en/campaigns/rimau-eye-treatment");
  await expect(main).toContainText("Who verified the need");

  await use.press(main.getByRole("link", { name: "Donate to Rimau" }));
  await use.pick(main.getByRole("radio", { name: "RM 20" }));
  await use.press(main.getByRole("button", { name: "Continue to check" }));
  await expect(page).toHaveURL("/en/campaigns/rimau-eye-treatment/donate/review?amount=20");
  await expect(row(page, "Amount").first()).toHaveText("RM 20");
  await expect(row(page, "Campaign")).toHaveText("Eye treatment for Rimau");
  await expect(main).toContainText("Simulated payment – no real money moves");
  await use.press(main.getByRole("button", { name: "Confirm simulated donation" }));

  // Since B-21 the reference is the uuid of the API record, also the storage key.
  const ref = await receiptRef(page, "rimau-eye-treatment");
  await expect(row(page, "Amount")).toHaveText("RM 20");
  await expect(row(page, "Campaign")).toHaveText("Eye treatment for Rimau");
  await expect(row(page, "Payment")).toHaveText("Simulated");
  const receipts = await page.evaluate(() => Object.keys(JSON.parse(sessionStorage.getItem("pawkind-receipts") ?? "{}")));
  expect(receipts).toEqual([ref]);
}
