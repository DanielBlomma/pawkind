import { expect, test } from "@playwright/test";

import { scrollWidth, smallTargets } from "./sponsorDashboardSteps";

test("without a sponsorship in the tab, the dashboard says so and links to the discovery page", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await page.goto("/en/sponsors/dashboard");
  await expect(page.getByText("This browser tab has no simulated sponsorship.", { exact: false })).toBeVisible();
  await expect(page.locator(".sponsor-list")).toHaveCount(0);
  expect(await scrollWidth(page)).toBe(0);
  expect(await smallTargets(page)).toEqual([]);
  await page.getByRole("link", { name: "Find campaigns to sponsor" }).click();
  await expect(page).toHaveURL("/en/sponsors");
});
