import { campaignFixtures } from "./campaignFixtures";
import type { Campaign, CampaignFixture, DemoDonation } from "./campaignTypes";
import { animals, shelters } from "./demoShelters";
import type { Animal, Shelter } from "./demoTypes";

/**
 * Demo fixture data for the prototype (memory #2116). Later the API replaces it.
 * All shelters, animals and stories are invented demo data. The UI marks each story and each image with "Demo".
 * There is no photo score: the sequence of the campaigns is the sequence of this list.
 */

export * from "./campaignFilter";
export * from "./campaignTypes";
export * from "./demoShelters";
export * from "./demoTypes";

/** The raised amount: the sum of the recorded donations (B-14). Simulated donations of donors do not change it. */
export function raisedAmount({ donations }: { donations: readonly DemoDonation[] }): number {
  return donations.reduce((sum, donation) => sum + donation.amount, 0);
}

const withRaised = (fixture: CampaignFixture): Campaign => ({
  ...fixture,
  raised: raisedAmount(fixture),
  verified: Boolean(fixture.verification),
});

export const campaigns: Campaign[] = campaignFixtures.map(withRaised);

/** A campaign with its animal and shelter, as the browse page shows it. */
export interface CampaignView {
  campaign: Campaign;
  animal: Animal;
  shelter: Shelter;
}

function byId<T extends { id: string }>(items: T[], id: string): T {
  const item = items.find((candidate) => candidate.id === id);
  if (!item) throw new Error(`Unknown fixture id: ${id}`);
  return item;
}

export const campaignViews: CampaignView[] = campaigns.map((campaign) => ({
  campaign,
  animal: byId(animals, campaign.animalId),
  shelter: byId(shelters, campaign.shelterId),
}));

/** The campaign with this id, or undefined for an unknown id. */
export function findCampaignView(id: string): CampaignView | undefined {
  return campaignViews.find((view) => view.campaign.id === id);
}
