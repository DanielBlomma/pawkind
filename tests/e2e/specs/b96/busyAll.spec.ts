import { expect } from "@playwright/test";

import { test } from "../consoleErrors";

// B-96: when the person selects Rescue and then All again before the Rescue answer comes, "See all" stays disabled
// until each answer has come. Else the Rescue answer can remove the card with the keyboard focus.
test("See all stays disabled until each chip has its answer (Rescue, then All)", async ({ page }) => {
  let release = () => {};
  const held = new Promise<void>((done) => (release = done));
  await page.route("**/en", async (route) => {
    if (route.request().method() === "POST") await held;
    await route.continue();
  });
  await page.goto("/en");
  const seeAll = page.getByRole("button", { name: "See all 8 campaigns" });
  const chips = page.getByRole("group", { name: "Type of help" });
  await expect(seeAll).toBeEnabled();
  await chips.getByRole("button", { name: "Rescue" }).click();
  await chips.getByRole("button", { name: "All" }).click();
  await expect(chips.getByRole("button", { name: "All" })).toHaveAttribute("aria-pressed", "true");
  await expect(seeAll).toBeDisabled();
  release();
  await expect(page.locator(".browse-count")).toHaveText("8 campaigns found");
  await expect(seeAll).toBeEnabled();
});
