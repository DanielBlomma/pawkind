import type { Page } from "@playwright/test";

import { newDonor } from "../donate/b138/donor";
import type { Texts } from "./state";
import { memberOf, moderator } from "./users";

type DownPage = { path: string; errors: (t: Texts) => string[]; user?: (page: Page) => Promise<void>; authOnly?: true };
const member = memberOf("paws-haven-kl");

/**
 * The pages that read the API, and the error texts of each page when the API does not answer. user logs in with the
 * API of the run (B-138 T3). authOnly: the page opens on the web app of authOnlyApi.ts, with only the session check.
 */
export const downPages: DownPage[] = [
  { path: "", errors: (t) => [t.Browse.loadError, t.DiscoverMap.error] },
  { path: "/shelters/demo", errors: (t) => [t.Shelter.donationsError] },
  { path: "/sponsors", errors: (t) => [t.Browse.loadError] },
  { path: "/sponsors/dashboard", errors: (t) => [t.Browse.loadError] },
  { path: "/campaigns/milo-vaccines", errors: (t) => [t.Campaign.loadErrorTitle] },
  { path: "/shelter/paws-haven-kl", errors: (t) => [t.ShelterPage.loadErrorTitle, t.Browse.loadError] },
  { path: "/shelter/paws-haven-kl?edit=demo", errors: (t) => [t.ShelterPage.loadErrorTitle, t.Browse.loadError] },
  { path: "/moderation", user: moderator, errors: (t) => [t.Moderation.loadError] },
  { path: "/moderation/shelters/paws-haven-kl", user: moderator, errors: (t) => [t.Moderation.historyError] },
  { path: "/provenance/milo-vaccines", user: moderator, errors: (t) => [t.Provenance.loadError] },
  { path: "/shelters", user: member, authOnly: true, errors: (t) => [t.Shelter.donationsError, t.Shelter.campaignsError] },
  { path: "/shelters/drafts/no-such-draft?dashboard=own", user: member, authOnly: true, errors: (t) => [t.OwnCampaign.loadError] },
  { path: "/my-animals", user: newDonor, errors: (t) => [t.Donor.loadError] },
  { path: "/campaigns/milo-vaccines/donate/receipt?ref=SIM-PAGE-TEST", user: newDonor, authOnly: true, errors: (t) => [t.Donor.followLoadError] },
];
