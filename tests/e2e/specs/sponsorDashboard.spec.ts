import { expect, test } from "@playwright/test";

import { cards, scrollWidth, smallTargets, sponsor, tabTo } from "./sponsorDashboardSteps";

// B-15, task 2: the dashboard shows only the amount and the public progress, labelled as illustrative.
test("at 320 CSS px the sponsor opens the dashboard with the keyboard and reads the amount and the progress as text", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await sponsor(page, "en", "milo-vaccines,lucky-rescue", 500);
  await tabTo(page, page.getByRole("link", { name: "Open your sponsor dashboard" }));
  await page.keyboard.press("Enter");

  await expect(page).toHaveURL("/en/sponsors/dashboard");
  await expect(page).toHaveTitle("Sponsor dashboard – PawKind demo");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Your sponsor dashboard");
  await expect(page.locator(".donate-notice")).toContainText("Simulated");
  await expect(page.getByText("Illustrative – not verified impact")).toBeVisible();
  await expect(page.getByRole("list").filter({ has: page.locator("h2") })).toHaveAccessibleDescription("Illustrative – not verified impact");
  const expected = [
    ["Demo", "Vaccines for Milo", "Paws Haven KL", "Your simulated amount", "RM 250", "Public progress of the campaign", "RM 120 raised of RM 500 (24%)"],
    ["Demo", "A safe place for Lucky", "Johor Furry Friends", "Your simulated amount", "RM 250", "Public progress of the campaign", "RM 300 raised of RM 1,200 (25%)"],
  ];
  expect(await cards(page)).toEqual(expected);
  expect(await scrollWidth(page)).toBe(0);
  expect(await smallTargets(page)).toEqual([]);

  // A reload in the same tab keeps the dashboard.
  await page.reload();
  expect(await cards(page)).toEqual(expected);
  await tabTo(page, page.getByRole("link", { name: "Sponsor more campaigns" }));
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL("/en/sponsors");
});
