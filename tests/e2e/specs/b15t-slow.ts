import type { Page } from "@playwright/test";

import { expect, rows } from "./b15t";

/** A portfolio of two campaigns with RM 500, so each campaign gets RM 250. */
export const choice = "?campaigns=milo-vaccines,lucky-rescue&amount=500";

/** Holds each script of the app until release(). */
export async function holdScripts(page: Page) {
  let release!: () => void;
  const released = new Promise<void>((resolve) => (release = resolve));
  await page.route("**/_next/static/**/*.js", async (route) => {
    await released;
    await route.continue();
  });
  return release;
}

export async function confirm(page: Page) {
  await expect(page).toHaveURL(`/en/sponsors/review${choice}`);
  await page.waitForLoadState("networkidle");
  await page.getByRole("button", { name: "Confirm simulated sponsorship" }).click();
  await parts(page);
}

export async function parts(page: Page) {
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Thank you for your sponsorship");
  expect((await rows(page)).slice(3).map((row) => row[1])).toEqual(["RM 250", "RM 250", "RM 500"]);
}
