import { expect, test } from "./b15t";
import { choice, confirm, holdScripts, parts } from "./b15t-slow";

// K1, K2: on a slow network the sponsor can push a button before the page scripts load. The choice must stay.
// force: a push on a button that is disabled until the scripts load does nothing, as for a user.
test("Continue before the scripts load keeps the two campaigns and the amount", async ({ page }) => {
  const release = await holdScripts(page);
  await page.goto(`/en/sponsors${choice}`, { waitUntil: "commit" });
  await page.getByRole("button", { name: "Continue to check" }).click({ force: true, noWaitAfter: true });
  release();
  await page.waitForLoadState("networkidle");
  if (!page.url().includes("/review")) {
    await expect(page.getByRole("checkbox", { checked: true })).toHaveCount(2);
    await expect(page.getByRole("textbox", { name: "Amount in RM" })).toHaveValue("500");
    await page.getByRole("button", { name: "Continue to check" }).click();
  }
  await confirm(page);
});

test("Confirm before the scripts load keeps the choice of the review page", async ({ page }) => {
  const release = await holdScripts(page);
  await page.goto(`/en/sponsors/review${choice}`, { waitUntil: "commit" });
  await page.getByRole("button", { name: "Confirm simulated sponsorship" }).click({ force: true, noWaitAfter: true });
  release();
  await page.waitForLoadState("networkidle");
  await (page.url().includes("/confirmation") ? parts(page) : confirm(page));
});
