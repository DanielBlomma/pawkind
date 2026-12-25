import { expect } from "@playwright/test";

import type { State } from "./state";

const receipt = "/campaigns/milo-vaccines/donate/receipt?ref=SIM-PAGE-TEST";

/** The errors of the login form, the shelter sign-up and the donor account on the receipt. */
export const accountStates: State[] = [
  {
    name: "the login with no email and no password",
    path: "/shelters/login",
    act: async (page, t) => {
      await page.getByRole("main").getByRole("button", { name: t.Login.submit }).click();
      await expect(page.getByRole("alert").filter({ hasText: t.Login.errorEmpty })).toBeVisible();
    },
  },
  {
    name: "the login with a wrong password",
    path: "/shelters/login",
    act: async (page, t) => {
      await page.getByRole("textbox", { name: t.Login.email }).fill("nobody@example.org");
      await page.getByLabel(t.Login.password).fill("not the password");
      await page.getByRole("main").getByRole("button", { name: t.Login.submit }).click();
      await expect(page.getByRole("alert").filter({ hasText: t.Login.errorWrong })).toBeVisible();
    },
  },
  {
    name: "the sign-up with a short password",
    path: "/shelters/signup",
    act: async (page, t) => {
      await page.getByRole("textbox", { name: t.Signup.shelterName }).fill("Test shelter");
      await page.getByRole("textbox", { name: t.Signup.email }).fill("test@example.org");
      await page.getByLabel(t.Signup.password).fill("short");
      await page.getByRole("button", { name: t.Signup.submit }).click();
      await expect(page.getByRole("alert").filter({ hasText: t.Signup.errorShort })).toBeVisible();
    },
  },
  {
    name: "the donor account with no email and no password",
    path: receipt,
    act: async (page, t) => {
      await page.getByRole("button", { name: t.Donor.submit }).click();
      await expect(page.getByRole("alert").filter({ hasText: t.Donor.errorEmpty })).toBeVisible();
    },
  },
];
