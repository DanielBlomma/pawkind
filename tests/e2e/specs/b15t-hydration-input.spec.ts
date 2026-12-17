import { expect, test } from "./b15t";
import { confirm, holdScripts } from "./b15t-slow";

// K1: before the page scripts load, the page would clear a choice. So the filter, the checkboxes and the amount
// field are disabled until then, as Continue is. After the load the sponsor selects two campaigns and confirms.
test("before the scripts load the sponsor controls are disabled, and after the load the sponsor completes a portfolio", async ({ page }) => {
  const release = await holdScripts(page);
  await page.goto("/en/sponsors", { waitUntil: "commit" });
  const main = page.getByRole("main");
  await expect(main.getByRole("button", { name: "Continue to check" })).toBeDisabled();
  await expect(main.getByRole("combobox", { name: "Type of help" })).toBeDisabled();
  await expect(main.getByRole("textbox", { name: "Amount in RM" })).toBeDisabled();
  await expect(main.getByRole("checkbox")).toHaveCount(7);
  for (const box of await main.getByRole("checkbox").all()) await expect(box).toBeDisabled();

  release();
  await expect(main.getByRole("button", { name: "Continue to check" })).toBeEnabled();
  await main.getByRole("checkbox", { name: "Vaccines for Milo" }).check();
  await main.getByRole("checkbox", { name: "A safe place for Lucky" }).check();
  await main.getByRole("textbox", { name: "Amount in RM" }).fill("500");
  await main.getByRole("button", { name: "Continue to check" }).click();
  await confirm(page);
});
