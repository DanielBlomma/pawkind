import { expect } from "@playwright/test";

import { user } from "./member";
import type { State } from "./state";

const update = "/campaigns/milo-vaccines/update?dashboard=own";

/** More pages of the member of member.ts: the update of an own campaign, the receipt and the history. */
export const memberPageStates: State[] = [
  {
    name: "the own update with no text",
    path: update,
    user,
    act: async (page, t) => {
      await page.getByRole("button", { name: t.Update.preview }).click();
      await expect(page.getByRole("main").getByRole("alert")).toContainText(t.Update.textRequired);
    },
  },
  {
    name: "the preview of the own update",
    path: update,
    user,
    act: async (page, t) => {
      await page.getByRole("main").getByLabel(t.Update.textLabel).fill("Milo had his first vaccine today.");
      await page.getByRole("button", { name: t.Update.preview }).click();
      await expect(page.locator("main h1")).toHaveText(t.Update.previewTitle);
    },
  },
  {
    name: "the receipt for a logged-in member",
    path: "/campaigns/milo-vaccines/donate/receipt?ref=SIM-PAGE-TEST",
    user,
    act: async (page, t) => {
      await expect(page.locator("main h1")).toHaveText(t.Donate.receiptTitle);
      await expect(page.locator(".donor-account")).toHaveCount(0);
    },
  },
  {
    name: "the AI and approval history of a member with no row",
    path: "/provenance/milo-vaccines",
    user,
    act: (page, t) => expect(page.getByText(t.Provenance.empty)).toBeVisible(),
  },
];
