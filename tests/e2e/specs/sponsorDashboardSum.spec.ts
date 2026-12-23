import { expect, test } from "@playwright/test";

import { cards, sponsor } from "./sponsorDashboardSteps";

test("in ms, two sponsorships add up for each campaign, and the public progress does not change", async ({ page }) => {
  await page.goto("/ms/campaigns/milo-vaccines");
  const progress = await page.locator(".campaign-progress-text").first().textContent();
  await sponsor(page, "ms", "milo-vaccines,lucky-rescue", 500);
  await sponsor(page, "ms", "milo-vaccines,oyen-sterilisation,lucky-rescue", 100);
  await page.getByRole("link", { name: "Buka papan pemuka penaja anda" }).click();

  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Papan pemuka penaja anda");
  await expect(page.getByText("Ilustrasi – bukan impak yang disahkan")).toBeVisible();
  const shown = await cards(page);
  expect(shown.map((card) => [card[1], card[4]])).toEqual([
    ["Vaksin untuk Milo", "RM 283.34"],
    ["Tempat selamat untuk Lucky", "RM 283.33"],
    ["Pemandulan untuk Oyen", "RM 33.33"],
  ]);
  expect(shown[0][6]).toBe(progress?.replace(/\u00a0/g, " "));

  await page.goto("/ms/campaigns/milo-vaccines");
  await expect(page.locator(".campaign-progress-text").first()).toHaveText(progress!);
});
