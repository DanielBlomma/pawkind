import { expect } from "@playwright/test";

import type { State } from "./state";
import { breakActions, holdActions } from "./steps";

const donate = "/campaigns/milo-vaccines/donate/review?amount=20";
const sponsor = "/sponsors/review?campaigns=milo-vaccines,lucky-rescue&amount=500";

/** The review pages of the donation and the sponsorship while Confirm waits, and when the server does not answer. */
export const confirmStates: State[] = [
  {
    name: "the review while the confirmation waits for the server",
    path: donate,
    holds: true,
    act: async (page, t) => {
      await holdActions(page, /\/donate\/review\?/);
      await page.getByRole("button", { name: t.Donate.paid }).click();
      await expect(page.getByRole("button", { name: t.Donate.confirming })).toHaveAttribute("aria-disabled", "true");
    },
  },
  {
    name: "the review when the server does not answer",
    path: donate,
    act: async (page, t) => {
      await breakActions(page, /\/donate\/review\?/);
      await page.getByRole("button", { name: t.Donate.paid }).click();
      await expect(page.getByText(t.Donate.apiUnavailable)).toBeVisible();
    },
  },
  {
    name: "the review while the confirmation waits for the server",
    path: sponsor,
    holds: true,
    act: async (page, t) => {
      await holdActions(page, /\/sponsors\/review\?/);
      await page.getByRole("button", { name: t.Sponsors.confirm }).click();
      await expect(page.getByRole("button", { name: t.Sponsors.confirming })).toHaveAttribute("aria-disabled", "true");
    },
  },
  {
    name: "the review when the server does not answer",
    path: sponsor,
    act: async (page, t) => {
      await breakActions(page, /\/sponsors\/review\?/);
      await page.getByRole("button", { name: t.Sponsors.confirm }).click();
      await expect(page.getByText(t.Sponsors.apiUnavailable)).toBeVisible();
    },
  },
];
