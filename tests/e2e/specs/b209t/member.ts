import { withMember } from "../b194/member";
import { test as base } from "../consoleErrors";
import { addSponsorCampaigns, type Campaigns } from "./campaigns";

/**
 * campaigns: four public campaigns of one new shelter for each worker. en and ms have only the text of the shelter in
 * that language, and enTranslated and msTranslated also have the translation. All rows are deleted at the end.
 */
export const test = base.extend<object, { campaigns: Campaigns }>({
  campaigns: [async ({}, use) => withMember(addSponsorCampaigns, use), { scope: "worker" }],
});
