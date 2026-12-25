import { expect, type Page } from "@playwright/test";

import { newDonor } from "../donate/b138/donor";
import { text, type DownPage } from "./downPages";
import { logOut } from "./downSession";
import type { Texts } from "./state";
import { memberOf } from "./users";

const member = memberOf("paws-haven-kl");
const main = (page: Page) => page.getByRole("main");

/** The member tries to publish an own update. */
async function publish(page: Page, t: Texts) {
  await main(page).getByLabel(t.Update.textLabel).fill("Milo had his first vaccine today.");
  await page.getByRole("button", { name: t.Update.preview }).click();
  await expect(page.locator("main h1")).toHaveText(t.Update.previewTitle);
  await page.getByRole("button", { name: t.Update.publish }).click();
}

/** The pages of a member and a donor when the session check answers and each data request fails (B-138 T3). */
const pages: DownPage[] = [
  { path: "/my-animals", user: newDonor, seen: (p, t) => [text(p, t.Donor.loadError), logOut(p, t)] },
  { path: "/shelters", user: member, seen: (p, t) => [text(p, t.Shelter.donationsError), text(p, t.Shelter.campaignsError)] },
  { path: "/shelters/drafts/no-such-draft?dashboard=own", user: member, seen: (p, t) => [text(p, t.OwnCampaign.loadError)] },
  { path: "/campaigns/milo-vaccines/donate/receipt?ref=SIM-PAGE-TEST", user: newDonor, seen: (p, t) => [text(p, t.Donor.followLoadError)] },
  { path: "/campaigns/milo-vaccines/update?dashboard=own", user: member, act: publish, seen: (p, t) => [text(p, t.Update.publishApiError)] },
];
export const ownPages = pages.map((one): DownPage => ({ ...one, authOnly: true }));
