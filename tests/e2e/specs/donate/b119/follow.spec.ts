import { expect } from "@playwright/test";

import { test } from "../../consoleErrors";
import { logInDonor } from "./account";
import { donate, emptyAccount, texts } from "./donor";

test("a logged-in donor: the donation goes into the account, and Follow saves in the account, not in the browser", async ({ page }) => {
  const t = texts.en;
  await logInDonor(page, await emptyAccount());
  await donate(page);
  const part = page.locator(".donor-account");
  await expect(part).toContainText(t.Donor.loggedIn);
  await expect(part.getByRole("textbox")).toHaveCount(0);

  const follow = page.locator(".donate-follow button");
  await expect(follow).toHaveAttribute("aria-pressed", "false");
  await follow.click();
  await expect(follow).toHaveAttribute("aria-pressed", "true");
  expect(await page.evaluate(() => localStorage.getItem("pawkind-follows"))).toBeNull();

  await part.getByRole("link", { name: t.Donor.myAnimalsLink }).click();
  await expect(page).toHaveURL("/en/my-animals");
  await expect(page.locator("#donor-donations + ul > li")).toHaveCount(1);
  await expect(page.locator("#donor-animals + ul > li")).toContainText(t.Donor.following);

  // Stop the follow on the receipt: My animals keeps the animal of the donation, without "You follow".
  await page.goBack();
  await expect(follow).toHaveAttribute("aria-pressed", "true");
  await follow.click();
  await expect(follow).toHaveAttribute("aria-pressed", "false");
  await page.goto("/en/my-animals");
  await expect(page.locator("#donor-animals + ul > li")).toHaveCount(1);
  await expect(page.locator("#donor-animals + ul > li")).not.toContainText(t.Donor.following);
});
