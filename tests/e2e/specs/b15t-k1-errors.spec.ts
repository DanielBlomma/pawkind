import { pictures } from "./b15t-flow";
import { expect, test } from "./b15t";

// K1 error cases: no campaign, an empty amount, below RM 100 and above RM 50,000. The limits themselves pass.
test("the sponsor sees an error for no campaign and for each wrong amount, and the limits pass", async ({ page }) => {
  await page.goto("/en/sponsors");
  await expect(page.getByRole("main").getByRole("button").last()).toBeEnabled(); // Enabled after hydration.
  const amount = page.getByRole("textbox", { name: "Amount in RM" });
  const go = page.getByRole("button", { name: "Continue to check" });
  await amount.fill("500");
  await go.click();
  await expect(page.getByRole("main").getByRole("alert")).toHaveText("Select one campaign or more");
  await expect(page.getByRole("checkbox").first()).toBeFocused();
  await expect(page).toHaveURL("/en/sponsors");

  await page.getByRole("checkbox", { name: "Vaccines for Milo" }).check();
  const wrong = [
    ["", "Enter the amount in RM"],
    ["99.99", "The amount is too small. Enter an amount from RM 100 to RM 50,000"],
    ["50,000.01", "The amount is too large. Enter an amount from RM 100 to RM 50,000"],
  ];
  for (const [text, error] of wrong) {
    await amount.fill(text);
    await go.click();
    await expect(amount).toHaveAttribute("aria-invalid", "true");
    await expect(amount).toHaveAccessibleDescription(new RegExp(error.replace(/\./g, "\\.").replace(/ /g, "\\s")));
    await expect(page.getByText(error)).toBeVisible();
    await expect(amount).toBeFocused();
    await expect(page).toHaveURL("/en/sponsors");
    if (text === "50,000.01") await pictures(page, "k1-errors");
  }
  for (const text of ["100", "50000"]) {
    await page.goto("/en/sponsors?campaigns=milo-vaccines");
    await expect(page.getByRole("checkbox", { name: "Vaccines for Milo" })).toBeChecked();
    await amount.fill(text);
    await go.click();
    await expect(page).toHaveURL(`/en/sponsors/review?campaigns=milo-vaccines&amount=${text}`);
  }
});
