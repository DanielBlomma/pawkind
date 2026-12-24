import { expect } from "@playwright/test";

import type { State } from "./state";
import { breakActions } from "./steps";

const amount = "/campaigns/milo-vaccines/donate";
const review = "/campaigns/milo-vaccines/donate/review?amount=20";

/** The steps of the donation flow and the errors of the amount form. */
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
    path: review,
    act: async (page, t) => {
      await page.getByRole("radio", { name: t.Donate.methodCard }).check();
      await expect(page.getByRole("button", { name: t.Donate.confirm })).toBeVisible();
    },
  },
  {
    name: "the review when the server does not answer",
    path: review,
    act: async (page, t) => {
      await breakActions(page, /\/donate\/review\?/);
      await page.getByRole("button", { name: t.Donate.paid }).click();
      await expect(page.getByText(t.Donate.apiUnavailable)).toBeVisible();
    },
  },
];
