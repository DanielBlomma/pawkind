import { expect } from "@playwright/test";

import { rows, test } from "./steps";

const query = "campaigns=milo-vaccines,bella-leg-surgery,lucky-rescue&amount=100";

test("a portfolio of three campaigns splits RM 100 as evenly as possible with the sum RM 100, and Back keeps the choice", async ({ page }) => {
  await page.goto("/en/sponsors");
  for (const name of ["Vaccines for Milo", "Leg surgery for Bella", "A safe place for Lucky"]) {
    await page.getByRole("checkbox", { name }).check();
  }
  await expect(page.getByText("3 campaigns selected")).toBeVisible();
  await page.getByRole("textbox", { name: "Amount in RM" }).fill("100");
  await page.getByRole("button", { name: "Continue to check" }).click();

  await expect(page).toHaveURL(`/en/sponsors/review?${query}`);
  const parts = [
    ["Vaccines for Milo – Paws Haven KL", "RM 33.34"],
    ["Leg surgery for Bella – Selangor Stray Care", "RM 33.33"],
    ["A safe place for Lucky – Johor Furry Friends", "RM 33.33"],
    ["Total", "RM 100"],
  ];
  expect(await rows(page)).toEqual(parts);

  await page.getByRole("link", { name: "Change the sponsorship" }).click();
  await expect(page).toHaveURL(`/en/sponsors?${query}`);
  await expect(page.getByRole("checkbox", { checked: true })).toHaveCount(3);
  await expect(page.getByRole("textbox", { name: "Amount in RM" })).toHaveValue("100");
  await page.getByRole("button", { name: "Continue to check" }).click();
  await page.getByRole("button", { name: "Confirm simulated sponsorship" }).click();

  await expect(page).toHaveURL(/\/en\/sponsors\/confirmation\?ref=/);
  expect((await rows(page)).slice(3)).toEqual(parts);
  // A reload keeps the confirmation.
  await page.reload();
  expect((await rows(page)).slice(3)).toEqual(parts);
  // Back skips the review page and keeps the choice.
  await page.goBack();
  await expect(page).toHaveURL(`/en/sponsors?${query}`);
  await expect(page.getByRole("checkbox", { checked: true })).toHaveCount(3);
});
