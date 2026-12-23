import type { Page } from "@playwright/test";

import { saveNewCampaigns } from "../b13-seed";
import { pages, saveReceipt } from "../pages";

/**
 * Each page of the prototype, without the locale prefix: the pages of the shared checks and the three states of the
 * draft editor (a draft, a published preview, not found). routes.spec.ts fails when a page route is not in this list.
 * The moderator pages (B-26), the moderator demo queue (B-118) and the provenance page (B-32) show their page for a
 * visitor without login. The shelter page (B-75) shows its public view and the demo edit mode. My animals (B-119)
 * shows the login state for a visitor without a session.
 */
export const prototypePages = [
  ...pages,
  "/shelters/drafts/draft-page-test",
  "/shelters/drafts/published-page-test",
  "/shelters/drafts/no-such-draft",
  "/moderation",
  "/moderation/demo",
  "/moderation/shelters/paws-haven-kl",
  "/moderation/campaigns/milo-vaccines",
  "/provenance/milo-vaccines",
  "/shelter/paws-haven-kl",
  "/shelter/paws-haven-kl?edit=demo",
  "/my-animals",
] as const;

/** Saves the demo receipt, the sponsorship and the new campaigns in the tab, so each page shows its content. */
export async function prepare(page: Page) {
  await saveReceipt(page);
  await saveNewCampaigns(page);
}
