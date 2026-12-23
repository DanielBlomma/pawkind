import { expect } from "@playwright/test";

import { test } from "../../consoleErrors";
import { logInDonor } from "./account";
import { emptyAccount, texts } from "./donor";

test("an empty account shows the empty state, and Log out opens Discover without the My animals link", async ({ page }) => {
  const t = texts.en;
  await logInDonor(page, await emptyAccount());
  await expect(page.getByRole("main")).toContainText(t.Donor.empty);
  await expect(page.getByRole("main").getByRole("link", { name: t.Donor.emptyLink })).toHaveAttribute("href", "/en");
  await expect(page.locator("#donor-animals, #donor-donations")).toHaveCount(0);
  await page.getByRole("button", { name: t.Shelter.logOut }).click();
  await expect(page).toHaveURL("/en");
  await expect(page.getByRole("navigation").getByRole("link", { name: t.Nav.myAnimals })).toHaveCount(0);
});
