import { animals, campaignViews, shelters, type Animal, type LocalText, type Shelter } from "./campaigns";

/**
 * Data of the shelter dashboard (screen 5): the demo shelter (#2302) or the shelter of a member (B-19). Draft and
 * in-review campaigns are not public, so Discover never shows them.
 */

/** The statuses in the sequence of the workflow. */
export const campaignStatuses = ["draft", "inReview", "published"] as const;
export type CampaignStatus = (typeof campaignStatuses)[number];

export interface DashboardCampaign {
  id: string;
  name: LocalText;
  animal: Animal;
  status: CampaignStatus;
}

export const demoShelterId = "paws-haven-kl";

function find<T extends { id: string }>(items: T[], id: string): T {
  const item = items.find((candidate) => candidate.id === id);
  if (!item) throw new Error(`Unknown fixture id: ${id}`);
  return item;
}

export const demoShelter: Shelter = find(shelters, demoShelterId);

/** Campaigns of the demo shelter that are not public yet. They have no campaign page. */
const unpublished: DashboardCampaign[] = [
  {
    id: "tompok-skin-treatment",
    name: { en: "Skin treatment for Tompok", ms: "Rawatan kulit untuk Tompok" },
    animal: find(animals, "tompok"),
    status: "draft",
  },
  {
    id: "gebu-dental-care",
    name: { en: "Dental care for Gebu", ms: "Rawatan gigi untuk Gebu" },
    animal: find(animals, "gebu"),
    status: "inReview",
  },
];

/** The campaigns of a shelter: first the unpublished ones, then the public campaigns of the shelter. */
export function shelterCampaigns(shelterId: string): DashboardCampaign[] {
  return [
    ...(shelterId === demoShelterId ? unpublished : []),
    ...campaignViews
      .filter((view) => view.shelter.id === shelterId)
      .map((view) => ({ id: view.campaign.id, name: view.campaign.name, animal: view.animal, status: "published" as const })),
  ];
}

/** The campaigns of the demo shelter. */
export const dashboardCampaigns = shelterCampaigns(demoShelterId);
