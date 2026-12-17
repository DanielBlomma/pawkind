import { expect, test, type Page } from "@playwright/test";

// B-15: on a slow network, Enter in the amount field before the page scripts load must not lose the choice.
const choice = "?campaigns=milo-vaccines,lucky-rescue&amount=500";

/** Holds each script of the app until release(). */
async function holdScripts(page: Page) {
  let release!: () => void;
  const released = new Promise<void>((resolve) => (release = resolve));
  await page.route("**/_next/static/**/*.js", async (route) => {
    await released;
    await route.continue();
  });
  return release;
}

test("Enter in the amount field before the scripts load keeps the choice, and the review shows RM 250 and RM 250", async ({ page }) => {
  const release = await holdScripts(page);
  await page.goto(`/en/sponsors${choice}`, { waitUntil: "commit" });
  const amount = page.getByRole("textbox", { name: "Amount in RM" });
  await amount.focus();
  await page.keyboard.press("Enter");
  release();
  await page.waitForLoadState("networkidle");

  await expect(page).toHaveURL(`/en/sponsors${choice}`);
  await expect(page.getByRole("checkbox", { checked: true })).toHaveCount(2);
  await expect(amount).toHaveValue("500");
  await amount.press("Enter");
  await expect(page).toHaveURL(`/en/sponsors/review${choice}`);
  const parts = page.locator(".donate-summary dd");
  await expect(parts).toHaveText(["RM 250", "RM 250", "RM 500"]);
});
