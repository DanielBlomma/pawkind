import { expect, test } from "@playwright/test";

test("K3: an unknown locale does not crash the app", async ({ page }) => {
  for (const path of ["/xx", "/xx/help", "/en-US"]) {
    const response = await page.goto(path);
    expect(response?.status(), path).toBe(404);
    await expect(page.getByRole("heading").first()).toBeVisible();
  }
});
