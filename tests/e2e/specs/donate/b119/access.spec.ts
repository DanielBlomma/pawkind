import { expect } from "@playwright/test";

import { test } from "../../consoleErrors";
import { logInDonor } from "./account";
import { emptyAccount, texts } from "./donor";

test("a donor gets no shelter page and no moderator page, also not the demo pages", async ({ page }) => {
  await logInDonor(page, await emptyAccount());
  for (const path of ["/shelters", "/shelters/demo", "/shelters/new", "/shelters/new?dashboard=own", "/moderation/demo"]) {
    await page.goto(`/en${path}`);
    await expect(page, path).toHaveURL("/en/my-animals");
  }
  await page.goto("/en/moderation");
  await expect(page.getByRole("main")).toContainText(texts.en.Moderation.notModerator);
  await expect(page.locator(".moderation-queue, table")).toHaveCount(0);
  await page.goto("/en/provenance/milo-vaccines");
  await expect(page.getByRole("main")).toContainText(texts.en.Provenance.noAccess);
});

test("without login, the demo pages stay open, and My animals shows the way to the login", async ({ page }) => {
  await page.goto("/en/shelters/demo");
  await expect(page).toHaveURL("/en/shelters/demo");
  await page.goto("/en/my-animals");
  await expect(page.getByRole("main")).toContainText(texts.en.Donor.loginNeeded);
  await expect(page.getByRole("main").getByRole("link", { name: texts.en.Donor.logIn })).toHaveAttribute("href", "/en/shelters/login");
  await expect(page.getByRole("navigation").getByRole("link", { name: texts.en.Nav.myAnimals })).toHaveCount(0);
});
