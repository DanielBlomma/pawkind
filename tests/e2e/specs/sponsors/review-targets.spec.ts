import { expect, type Page } from "@playwright/test";

import { test } from "./steps";

/** The texts of the checkbox labels, links and buttons in main that are smaller than 44x44 CSS px. */
async function smallTargets(page: Page) {
  return page
    .getByRole("main")
    .locator("label.pk-choice, a, button")
    .evaluateAll((elements) => {
      const small = elements.filter((element) => {
        const rect = element.getBoundingClientRect();
        return rect.width < 44 || rect.height < 44;
      });
      return small.map((element) => element.textContent?.trim());
    });
}

test("an invalid review URL goes back to the discovery page", async ({ page }) => {
  for (const query of ["?campaigns=coco-food&amount=500", "?campaigns=milo-vaccines&amount=99", "?amount=500", ""]) {
    await page.goto(`/en/sponsors/review${query}`);
    await expect(page).toHaveURL("/en/sponsors");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Sponsor animal campaigns");
  }
});

test("at 320 CSS px each checkbox label, link and button of the sponsor pages is 44x44 CSS px or more", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await page.goto("/en/sponsors?campaigns=milo-vaccines,lucky-rescue&amount=500");
  expect(await smallTargets(page)).toEqual([]);
  await page.getByRole("button", { name: "Continue to check" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Check your sponsorship");
  expect(await smallTargets(page)).toEqual([]);
  await page.getByRole("button", { name: "Confirm simulated sponsorship" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Thank you for your sponsorship");
  expect(await smallTargets(page)).toEqual([]);
});
