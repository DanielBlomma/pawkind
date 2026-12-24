import { expect } from "@playwright/test";

import type { State } from "./state";
import { breakActions } from "./steps";

const review = "/sponsors/review?campaigns=milo-vaccines,lucky-rescue&amount=500";

/** The sponsor flow from the selection to the confirmation, with its errors. The confirmation is in prototypePages. */
export const sponsorStates: State[] = [
  {
    name: "the selection with no campaign and no amount",
    path: "/sponsors",
    act: async (page, t) => {
      await page.getByRole("button", { name: t.Donate.continue }).click();
      await expect(page.getByRole("alert").filter({ hasText: t.Sponsors.errorChoose })).toBeVisible();
      await expect(page.getByText(t.Donate.errorRequired)).toBeVisible();
    },
  },
  {
    name: "a type of help, a selected recommendation and a too small amount",
    path: "/sponsors",
    act: async (page, t) => {
      await page.getByLabel(t.Browse.causeLabel).selectOption("medical");
      const amount = page.getByRole("textbox", { name: t.Sponsors.amountLabel });
      await amount.fill("1");
      const recommended = page.getByRole("button", { name: t.Sponsors.select }).first();
      await recommended.click();
      await page.getByRole("button", { name: t.Donate.continue }).click();
      await expect(page.locator("[aria-pressed=true]").first()).toBeVisible();
      await expect(amount).toHaveAttribute("aria-invalid", "true");
    },
  },
  {
    name: "the review when the server does not answer",
    path: review,
    act: async (page, t) => {
      await breakActions(page, /\/sponsors\/review\?/);
      await page.getByRole("button", { name: t.Sponsors.confirm }).click();
      await expect(page.getByText(t.Sponsors.apiUnavailable)).toBeVisible();
    },
  },
];
