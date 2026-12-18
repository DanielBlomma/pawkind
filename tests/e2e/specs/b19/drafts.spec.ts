import { expect } from "@playwright/test";

import { test } from "../consoleErrors";
import { makeMember } from "./accounts";
import { logIn } from "./login";
import { lunaCard, saveLunaFrom } from "./drafts";

/** The drafts of a member stay on the dashboard of its shelter, and each flow goes back to the dashboard where it started. */
test("a draft of a member shows only on its own dashboard, also after a login of another member in the tab", async ({ page }) => {
  await logIn(page, makeMember("selangor-stray-care"));
  await saveLunaFrom(page);
  await expect(page).toHaveURL("/en/shelters");
  await expect(lunaCard(page)).toBeVisible();
  await page.getByRole("main").getByRole("link", { name: "Edit draft" }).click();
  await expect(page).toHaveURL(/\/en\/shelters\/drafts\/[^/?]+\?dashboard=own$/);
  await page.getByRole("main").getByRole("link", { name: "Back to the dashboard" }).click();
  await expect(page).toHaveURL("/en/shelters");

  await page.goto("/en/shelters/demo");
  await expect(page.getByRole("main").getByRole("heading", { level: 3 }).first()).toBeVisible();
  await expect(lunaCard(page)).toHaveCount(0);

  await page.goto("/en/shelters");
  await page.getByRole("main").getByRole("button", { name: "Log out" }).click();
  await logIn(page, makeMember("island-animal-rescue"));
  await expect(page.getByText("Island Animal Rescue, Penang", { exact: true })).toBeVisible();
  await expect(lunaCard(page)).toHaveCount(0);
});

test("with the login of a member, a flow from the demo dashboard goes back to the demo dashboard", async ({ page }) => {
  await logIn(page, makeMember("selangor-stray-care"));
  await page.goto("/en/shelters/demo");
  await saveLunaFrom(page);
  await expect(page).toHaveURL("/en/shelters/demo");
  await expect(lunaCard(page)).toBeVisible();
  await page.goto("/en/shelters");
  await expect(page.getByText("Selangor Stray Care, Selangor", { exact: true })).toBeVisible();
  await expect(lunaCard(page)).toHaveCount(0);
});
