import { expect, test } from "@playwright/test";

import { rm } from "./steps";

for (const { input, message } of [
  { input: "", message: "Enter the amount in RM" },
  { input: "abc", message: "Enter the amount as a number, for example 25 or 25.50" },
  { input: "4.99", message: `The amount is too small. Enter an amount from ${rm("5")} to ${rm("10,000")}` },
  { input: "10000.01", message: `The amount is too large. Enter an amount from ${rm("5")} to ${rm("10,000")}` },
]) {
  test(`another amount "${input}" shows an alert, and the focus goes to the field`, async ({ page }) => {
    await page.goto("/en/campaigns/milo-vaccines/donate");
    await page.getByRole("radio", { name: "Another amount" }).check();
    const field = page.getByRole("textbox", { name: "Amount in RM" });
    await field.fill(input);
    await page.getByRole("button", { name: "Continue to check" }).click();
    await expect(page.getByRole("main").getByRole("alert")).toHaveText(message);
    await expect(field).toBeFocused();
    await expect(field).toHaveAttribute("aria-invalid", "true");
    await expect(field).toHaveAccessibleDescription(new RegExp(message.replace(/[.()]/g, "\\$&")));
    await expect(page).toHaveURL("/en/campaigns/milo-vaccines/donate");
  });
}

test("without a choice, an alert shows and the focus goes to the first amount", async ({ page }) => {
  await page.goto("/en/campaigns/milo-vaccines/donate");
  await page.getByRole("button", { name: "Continue to check" }).click();
  await expect(page.getByRole("main").getByRole("alert")).toHaveText("Choose an amount, or choose Another amount and enter it");
  await expect(page.getByRole("radio", { name: rm("20") })).toBeFocused();
});
