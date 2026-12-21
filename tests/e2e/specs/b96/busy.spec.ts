import { expect } from "@playwright/test";

import { tabTo } from "../donate/journey/steps";
import { test } from "../consoleErrors";

// B-96: while a chip waits for its list, "See all" is disabled, so a keyboard user cannot open the old list and lose
// the focus when the new list comes. The answer of the server action is held back until the test releases it.
test("See all is disabled while a chip waits for its list, with the keyboard only", async ({ page }) => {
  let release = () => {};
  const held = new Promise<void>((done) => (release = done));
  await page.route("**/en", async (route) => {
    if (route.request().method() === "POST") await held;
    await route.continue();
  });
  await page.goto("/en");
  const seeAll = page.getByRole("button", { name: "See all 8 campaigns" });
  const rescue = page.getByRole("group", { name: "Type of help" }).getByRole("button", { name: "Rescue" });
  await expect(seeAll).toBeEnabled();
  await tabTo(page, rescue);
  await page.keyboard.press("Enter");
  await expect(rescue).toHaveAttribute("aria-pressed", "true");
  await expect(seeAll).toBeDisabled();
  release();
  await expect(page.locator(".browse-count")).toHaveText("1 campaign found for Rescue");
  await expect(page.locator(".browse-list > li")).toHaveCount(1);
  await expect(seeAll).toHaveCount(0);
});
