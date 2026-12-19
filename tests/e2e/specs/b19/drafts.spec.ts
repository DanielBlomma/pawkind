import { expect } from "@playwright/test";

import { test } from "../consoleErrors";
import { makeMember } from "./accounts";
import { logIn } from "./login";
import { approvedShelter, saveInApi } from "../b22/steps";
import { lunaCard, saveLunaFrom } from "./drafts";

/**
 * The campaigns of an approved shelter are in the API since B-22: they show only on its own dashboard, also after a login
 * of another member in the tab. Each flow goes back to the dashboard where it started.
 */
test("a campaign of a member shows only on its own dashboard, also after a login of another member in the tab", async ({ page }) => {
  const campaign = page.getByRole("main").getByRole("heading", { level: 3, name: "Help Luna: Eye surgery" });
  await approvedShelter(page);
  await saveInApi(page);
  await page.getByRole("main").getByRole("link", { name: "Back to the dashboard" }).click();
  await expect(page).toHaveURL("/en/shelters");
  await expect(campaign).toBeVisible();

  await page.goto("/en/shelters/demo");
  await expect(page.getByRole("main").getByRole("heading", { level: 3 }).first()).toBeVisible();
  await expect(campaign).toHaveCount(0);

  await page.goto("/en/shelters");
  await page.getByRole("main").getByRole("button", { name: "Log out" }).click();
  await logIn(page, makeMember("island-animal-rescue"));
  await expect(page.getByText("Island Animal Rescue, Penang", { exact: true })).toBeVisible();
  await expect(campaign).toHaveCount(0);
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
