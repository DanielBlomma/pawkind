import { randomUUID } from "node:crypto";

import { expect, type Page } from "@playwright/test";

import type { State, Texts } from "./state";

/** Makes a new donor account on the receipt. The demo receipt is not in the API, so the claim of it fails. */
async function signUp(page: Page, t: Texts) {
  const form = page.getByRole("main").locator("section.donor-account");
  await form.getByRole("textbox", { name: t.Donor.email }).fill(`donor-${randomUUID()}@example.org`);
  await form.getByLabel(t.Donor.password).fill("a long demo password");
  await form.getByRole("button", { name: t.Donor.submit }).click();
  await expect(page.getByText(t.Donor.claimFailed)).toBeVisible();
}

/** The donor account after the sign-up on the receipt, and My animals of the new donor. */
export const donorStates: State[] = [
  { name: "the receipt after a new donor account", path: "/campaigns/milo-vaccines/donate/receipt?ref=SIM-PAGE-TEST", act: signUp },
  {
    name: "My animals of a new donor",
    path: "/campaigns/milo-vaccines/donate/receipt?ref=SIM-PAGE-TEST",
    act: async (page, t) => {
      await signUp(page, t);
      await page.goto(page.url().replace(/\/campaigns\/.*$/, "/my-animals"));
      await expect(page.getByText(t.Donor.empty)).toBeVisible();
    },
  },
];
