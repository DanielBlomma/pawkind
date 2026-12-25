import { expect, type Page } from "@playwright/test";

import { holdScripts } from "../b15t-slow";
import type { State } from "./state";

/** The page again, with its server HTML only: the scripts of the app wait, as on a slow network. */
async function beforeScripts(page: Page) {
  await holdScripts(page);
  await page.reload({ waitUntil: "domcontentloaded" });
  await expect(page.locator("main h1")).toBeVisible();
}

/** The empty tab and the pages before the scripts load, for the pages that read the API or the tab. */
export const loadingStates: State[] = [
  { name: "Discover before the scripts load", path: "", act: beforeScripts, holds: true },
  { name: "the sponsor list before the scripts load", path: "/sponsors", act: beforeScripts, holds: true },
  { name: "the review before the scripts load", path: "/campaigns/milo-vaccines/donate/review?amount=20", act: beforeScripts, holds: true },
  {
    name: "the sponsor dashboard with no sponsorship",
    path: "/sponsors/dashboard",
    emptyTab: true,
    act: async (page, t) => expect(page.getByText(t.Sponsors.dashboardEmpty)).toBeVisible(),
  },
  {
    name: "the demo dashboard with no new campaign",
    path: "/shelters/demo",
    emptyTab: true,
    act: async (page, t) => expect(page.getByRole("link", { name: t.DraftEditor.editLink })).toHaveCount(0),
  },
];
