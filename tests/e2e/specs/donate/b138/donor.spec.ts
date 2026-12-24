import { expect } from "@playwright/test";

import { scanStates } from "../../axeStates/run";
import { test } from "../../consoleErrors";
import { donor, newDonor } from "./donor";

// B-138 T2: the donations of a donor change the raised amounts, so the test is in the project "donations".
test.describe.configure({ mode: "serial" });

scanStates([
  {
    name: "My animals with two donations and a follow",
    path: "/my-animals",
    user: donor,
    act: async (page, t) => {
      await expect(page.locator("#donor-donations + ul > li")).toHaveCount(2);
      await expect(page.locator("#donor-animals + ul > li")).toHaveCount(3);
      const coco = page.locator("#donor-animals + ul > li").filter({ hasText: "Coco" });
      await expect(coco.getByText(t.Donor.following)).toBeVisible();
    },
  },
  {
    name: "the receipt of a new donation of a logged-in donor after Follow",
    path: "/campaigns/milo-vaccines/donate/review?amount=20",
    user: newDonor,
    act: async (page, t) => {
      await page.getByRole("button", { name: t.Donate.paid }).click();
      await expect(page).toHaveURL(/\/donate\/receipt\?ref=/);
      await expect(page.getByText(t.Donor.loggedIn)).toBeVisible();
      await page.getByRole("button", { name: t.Donate.follow }).click();
      await expect(page.getByRole("button", { name: t.Donate.following, pressed: true })).toBeVisible();
    },
  },
]);
