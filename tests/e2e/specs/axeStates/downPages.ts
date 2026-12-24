import type { Locator, Page } from "@playwright/test";

import { newDonor } from "../donate/b138/donor";
import type { Texts } from "./state";
import { moderator } from "./users";

/**
 * One page that reads the API: seen gives the elements that show its error state. user logs in with the API of the run
 * (B-138 T3). authOnly: the page opens on the web app of authOnlyApi.ts, where only the session check answers. act:
 * the steps after the page opens.
 */
export type DownPage = {
  path: string;
  seen: (page: Page, t: Texts) => Locator[];
  user?: (page: Page) => Promise<void>;
  authOnly?: true;
  act?: (page: Page, t: Texts) => Promise<void>;
};

export const text = (page: Page, value: string) => page.getByText(value).first();
const errors = (...keys: ((t: Texts) => string)[]) => (page: Page, t: Texts) => keys.map((key) => text(page, key(t)));

/** The pages with the full API down: no session check and no data. */
export const downPages: DownPage[] = [
  { path: "", seen: errors((t) => t.Browse.loadError, (t) => t.DiscoverMap.error) },
  { path: "/shelters/demo", seen: errors((t) => t.Shelter.donationsError) },
  { path: "/sponsors", seen: errors((t) => t.Browse.loadError) },
  { path: "/sponsors/dashboard", seen: errors((t) => t.Browse.loadError) },
  { path: "/campaigns/milo-vaccines", seen: errors((t) => t.Campaign.loadErrorTitle) },
  { path: "/shelter/paws-haven-kl", seen: errors((t) => t.ShelterPage.loadErrorTitle, (t) => t.Browse.loadError) },
  { path: "/shelter/paws-haven-kl?edit=demo", seen: errors((t) => t.ShelterPage.loadErrorTitle, (t) => t.Browse.loadError) },
  { path: "/moderation", user: moderator, seen: errors((t) => t.Moderation.loadError) },
  { path: "/moderation/shelters/paws-haven-kl", user: moderator, seen: errors((t) => t.Moderation.historyError) },
  { path: "/provenance/milo-vaccines", user: moderator, seen: errors((t) => t.Provenance.loadError) },
  { path: "/my-animals", user: newDonor, seen: errors((t) => t.Donor.loadError) },
];
