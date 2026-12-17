import { pictures } from "./b15t-flow";
import { expect, rows, tabTo, test } from "./b15t";

// K1: at 320 CSS px, with only the keyboard, the sponsor filters by Sterilisation and selects one campaign.
test("at 320 CSS px the sponsor filters by Sterilisation and selects one campaign with the keyboard", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await page.goto("/en/sponsors");
  await expect(page.getByRole("main").getByRole("button").last()).toBeEnabled(); // Enabled after hydration.
  const filter = page.getByRole("combobox", { name: "Type of help" });
  await tabTo(page, filter);
  await page.keyboard.type("Sterilisation");
  await expect(filter).toHaveValue("sterilisation");
  await expect(page.getByRole("checkbox")).toHaveCount(2);

  const max = page.getByRole("checkbox", { name: "Sterilisation for Max" });
  await tabTo(page, max);
  await page.keyboard.press("Space");
  await expect(max).toBeChecked();
  await expect(page.getByRole("checkbox", { name: "Sterilisation for Oyen" })).not.toBeChecked();
  await expect(page.getByText("1 campaign selected")).toBeVisible();
  const amount = page.getByRole("textbox", { name: "Amount in RM" });
  await tabTo(page, amount);
  await page.keyboard.type("100");
  await pictures(page, "k1");
  await amount.focus();
  await page.keyboard.press("Enter");

  await expect(page).toHaveURL("/en/sponsors/review?campaigns=max-sterilisation&amount=100");
  expect(await rows(page)).toEqual([
    ["Sterilisation for Max – Paws Haven KL", "RM 100"],
    ["Total", "RM 100"],
  ]);
});
