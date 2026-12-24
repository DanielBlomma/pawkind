import { expect } from "@playwright/test";

import type { State } from "./state";

const amount = "/campaigns/milo-vaccines/donate";

/** The errors of the amount form and the simulated card on the review. confirm.ts has Confirm. */
export const donateStates: State[] = [
  {
    name: "the amount form with no amount",
    path: amount,
    act: async (page, t) => {
      await page.getByRole("button", { name: t.Donate.continue }).click();
      await expect(page.getByText(t.Donate.errorChoose)).toBeVisible();
    },
  },
  {
    name: "the other amount with a wrong format",
    path: amount,
    act: async (page, t) => {
      await page.getByRole("radio", { name: t.Donate.otherOption }).check();
      await page.getByRole("textbox", { name: t.Donate.otherLabel }).fill("abc");
      await page.getByRole("button", { name: t.Donate.continue }).click();
      await expect(page.getByText(t.Donate.errorFormat)).toBeVisible();
    },
  },
  {
    name: "the review with the simulated card",
    path: "/campaigns/milo-vaccines/donate/review?amount=20",
    act: async (page, t) => {
      await page.getByRole("radio", { name: t.Donate.methodCard }).check();
      await expect(page.getByRole("button", { name: t.Donate.confirm })).toBeVisible();
    },
  },
];
