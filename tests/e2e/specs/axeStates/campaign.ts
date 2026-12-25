import { expect } from "@playwright/test";

import type { State } from "./state";
import { breakActions } from "./steps";

const path = "/campaigns/milo-vaccines";

/** The open report panel on the campaign page, with its errors. */
export const campaignStates: State[] = [
  {
    name: "the report panel with no reason",
    path,
    act: async (page, t) => {
      await page.getByText(t.Report.open).click();
      await page.getByRole("button", { name: t.Report.send }).click();
      await expect(page.getByRole("alert").filter({ hasText: t.Report.reasonMissing })).toBeVisible();
    },
  },
  {
    name: "the report panel when the server does not answer",
    path,
    act: async (page, t) => {
      await breakActions(page, /\/campaigns\/milo-vaccines$/);
      await page.getByText(t.Report.open).click();
      await page.getByRole("radio", { name: t.Moderation.reasons.duplicate }).check();
      await page.getByRole("button", { name: t.Report.send }).click();
      await expect(page.getByText(t.Report.failed)).toBeVisible();
    },
  },
];
